import prisma from "../config/db.js";
import { sendAbandonedCartEmail } from "../services/emailsendService.js";

const ABANDONED_THRESHOLD_HOURS = Number(process.env.ABANDONED_CART_HOURS || 2);

/**
 * Syncs the logged-in customer's active cart items into the AbandonedCart table.
 * If the cart is emptied, deletes any existing abandoned-cart record.
 */
export const syncAbandonedCart = async (req, res) => {
  try {
    const customerId = req.user?.id;
    if (!customerId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const normalizedItems = items
      .filter((item) => item && (item.id || item.productId))
      .map((item) => ({
        productId: String(item.id || item.productId),
        title: String(item.title || item.name || "Dress").slice(0, 180),
        variant: item.variant ? String(item.variant).slice(0, 80) : "",
        price: Math.max(0, Number(item.price) || 0),
        quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
        productImg: item.productImg ? String(item.productImg) : "",
      }));

    if (normalizedItems.length === 0) {
      await prisma.abandonedCart.deleteMany({ where: { customerId } });
      return res.status(200).json({ success: true, cleared: true });
    }

    const subtotal = Math.round(
      normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    );
    const itemCount = normalizedItems.reduce((sum, item) => sum + item.quantity, 0);

    const record = await prisma.abandonedCart.upsert({
      where: { customerId },
      update: {
        items: normalizedItems,
        subtotal,
        itemCount,
        reminderSent: false,
        reminderSentAt: null,
        whatsappFollowUp: false,
      },
      create: {
        customerId,
        items: normalizedItems,
        subtotal,
        itemCount,
      },
    });

    return res.status(200).json({ success: true, data: record });
  } catch (error) {
    console.error("syncAbandonedCart error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to sync cart." });
  }
};

/**
 * Admin: Lists all abandoned carts (with customer contact details & items).
 */
export const getAllAbandonedCarts = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Admins only." });
    }

    const carts = await prisma.abandonedCart.findMany({
      where: { itemCount: { gt: 0 } },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            city: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const cutoffMs = Date.now() - ABANDONED_THRESHOLD_HOURS * 60 * 60 * 1000;
    const enriched = carts.map((cart) => {
      const updatedMs = new Date(cart.updatedAt).getTime();
      const minutesIdle = Math.max(0, Math.round((Date.now() - updatedMs) / 60000));
      return {
        ...cart,
        minutesIdle,
        isAbandonedEligible: updatedMs <= cutoffMs,
      };
    });

    return res.status(200).json({
      success: true,
      thresholdHours: ABANDONED_THRESHOLD_HOURS,
      data: enriched,
    });
  } catch (error) {
    console.error("getAllAbandonedCarts error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch abandoned carts." });
  }
};

/**
 * Admin: Manually sends (or re-sends) a recovery reminder email for a specific abandoned cart.
 */
export const sendManualCartReminder = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Admins only." });
    }

    const { id } = req.params;
    const cart = await prisma.abandonedCart.findUnique({
      where: { id },
      include: {
        customer: { select: { name: true, email: true } },
      },
    });

    if (!cart || !cart.customer?.email) {
      return res.status(404).json({ success: false, message: "Abandoned cart or customer email not found." });
    }

    const items = Array.isArray(cart.items) ? cart.items : [];
    await sendAbandonedCartEmail({
      toEmail: cart.customer.email,
      customerName: cart.customer.name,
      items,
      subtotal: cart.subtotal,
    });

    const updated = await prisma.abandonedCart.update({
      where: { id },
      data: {
        reminderSent: true,
        reminderSentAt: new Date(),
      },
    });

    return res.status(200).json({
      success: true,
      message: `Recovery email sent to ${cart.customer.email}!`,
      data: updated,
    });
  } catch (error) {
    console.error("sendManualCartReminder error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to send reminder email." });
  }
};

/**
 * Admin: Marks an abandoned cart as followed-up via WhatsApp.
 */
export const markCartWhatsappFollowed = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Admins only." });
    }

    const { id } = req.params;
    const updated = await prisma.abandonedCart.update({
      where: { id },
      data: { whatsappFollowUp: true },
    });

    return res.status(200).json({
      success: true,
      message: "Marked as followed up on WhatsApp.",
      data: updated,
    });
  } catch (error) {
    console.error("markCartWhatsappFollowed error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to update WhatsApp follow-up status." });
  }
};

/**
 * Background Worker: Scans carts left unpurchased for 2+ hours and sends automatic recovery emails.
 */
export const processAbandonedCartReminders = async () => {
  try {
    const cutoff = new Date(Date.now() - ABANDONED_THRESHOLD_HOURS * 60 * 60 * 1000);
    const dueCarts = await prisma.abandonedCart.findMany({
      where: {
        reminderSent: false,
        itemCount: { gt: 0 },
        updatedAt: { lte: cutoff },
      },
      include: {
        customer: { select: { name: true, email: true } },
      },
      take: 25,
    });

    for (const cart of dueCarts) {
      if (!cart.customer?.email) continue;
      const items = Array.isArray(cart.items) ? cart.items : [];
      if (items.length === 0) continue;

      const sent = await sendAbandonedCartEmail({
        toEmail: cart.customer.email,
        customerName: cart.customer.name,
        items,
        subtotal: cart.subtotal,
      });

      if (sent) {
        await prisma.abandonedCart.update({
          where: { id: cart.id },
          data: {
            reminderSent: true,
            reminderSentAt: new Date(),
          },
        });
      }
    }
  } catch (error) {
    console.warn("⚠️ Abandoned cart background sweep skipped:", error.message);
  }
};

let schedulerStarted = false;
export const startAbandonedCartScheduler = () => {
  if (schedulerStarted) return;
  schedulerStarted = true;

  // Initial check 45 seconds after boot, then every 15 minutes
  setTimeout(() => {
    processAbandonedCartReminders();
  }, 45 * 1000);

  setInterval(() => {
    processAbandonedCartReminders();
  }, 15 * 60 * 1000);
};
