import prisma from "../config/db.js";
import redis from "../config/redisClients.js";
import { fastCacheInvalidate } from "../utils/fastCache.js";

export const ALLOWED_TRANSITIONS = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"], // CANCELLED allowed only with admin override + reason
  DELIVERED: [],
  CANCELLED: [],
};

export const generateOrderNumber = async () => {
  const year = new Date().getFullYear();
  const count = await prisma.orders.count();
  const seq = String(count + 1).padStart(6, "0");
  const candidate = `ORD-${year}-${seq}`;

  const exists = await prisma.orders.findUnique({
    where: { orderNumber: candidate },
    select: { id: true },
  });
  if (!exists) return candidate;

  const suffix = String(Date.now()).slice(-4);
  return `ORD-${year}-${seq}-${suffix}`;
};

export const invalidateOrderAndReportCaches = async (orderId = null) => {
  fastCacheInvalidate("overview", "reports:", "orders:");
  try {
    const keysToDelete = ["overview", "orders:page:1:limit:10"];
    if (orderId) keysToDelete.push(`order:${orderId}`);
    await redis.del(...keysToDelete);
    const reportKeys = await redis.keys("reports:*");
    if (Array.isArray(reportKeys) && reportKeys.length > 0) {
      await redis.del(...reportKeys);
    }
  } catch {
    // Graceful fallback when Redis is offline
  }
};

export const validateAndTransitionOrderStatus = async ({
  orderId,
  nextStatus,
  actorId,
  actorRole = "Admin",
  courierName = "",
  trackingNumber = "",
  cancelReason = "",
  adminOverride = false,
  note = "",
}) => {
  const targetStatus = String(nextStatus || "").trim().toUpperCase();
  const validStatuses = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];
  if (!validStatuses.includes(targetStatus)) {
    const err = new Error(`Invalid status "${nextStatus}". Allowed: ${validStatuses.join(", ")}.`);
    err.statusCode = 400;
    throw err;
  }

  const order = await prisma.orders.findUnique({
    where: { id: orderId },
    include: {
      customer: {
        select: { id: true, name: true, email: true, phone: true, address: true, city: true },
      },
      orderItems: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              title: true,
              price: true,
              Discount: true,
              productImg: true,
              stock: true,
              sizePricing: true,
              CategoryId: true,
            },
          },
        },
      },
    },
  });

  if (!order) {
    const err = new Error("Order not found.");
    err.statusCode = 404;
    throw err;
  }

  const currentStatus = String(order.status || "PENDING").toUpperCase();
  if (currentStatus === targetStatus) {
    const err = new Error(`Order is already ${targetStatus}.`);
    err.statusCode = 400;
    throw err;
  }

  const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];
  const isShippedCancelOverride =
    currentStatus === "SHIPPED" &&
    targetStatus === "CANCELLED" &&
    actorRole === "Admin" &&
    Boolean(adminOverride);

  if (!allowedNext.includes(targetStatus) && !isShippedCancelOverride) {
    const err = new Error(
      `Invalid status transition: cannot move from ${currentStatus} to ${targetStatus}.`
    );
    err.statusCode = 400;
    throw err;
  }

  const updateData = {
    status: targetStatus,
  };

  if (targetStatus === "SHIPPED") {
    const cleanCourier = String(courierName || "").trim();
    const cleanTracking = String(trackingNumber || "").trim();
    if (!cleanCourier || !cleanTracking) {
      const err = new Error("Courier name and tracking number are required when marking an order as SHIPPED.");
      err.statusCode = 400;
      throw err;
    }
    updateData.courierName = cleanCourier;
    updateData.trackingNumber = cleanTracking;
    updateData.shippedAt = new Date();
  }

  if (targetStatus === "DELIVERED") {
    updateData.deliveredAt = new Date();
    updateData.isDelivered = true;
    if (String(order.paymentMethod || "COD").toUpperCase() === "COD") {
      updateData.paymentStatus = "PAID";
      updateData.isPaid = true;
    }
  }

  if (targetStatus === "CANCELLED") {
    const cleanReason = String(cancelReason || "").trim();
    if (!cleanReason) {
      const err = new Error("A cancellation reason is required.");
      err.statusCode = 400;
      throw err;
    }
    updateData.cancelledAt = new Date();
    updateData.cancelReason = cleanReason.slice(0, 300);
    updateData.cancelledBy = actorRole === "Admin" ? "ADMIN" : "CUSTOMER";
    if (order.paymentStatus === "PAID") {
      updateData.paymentStatus = "REFUNDED";
    }
  }

  const existingHistory = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const historyNote =
    note ||
    (targetStatus === "SHIPPED"
      ? `Shipped via ${updateData.courierName} (${updateData.trackingNumber})`
      : targetStatus === "CANCELLED"
      ? `Cancelled by ${updateData.cancelledBy}: ${updateData.cancelReason}`
      : `Status updated to ${targetStatus}`);

  updateData.statusHistory = [
    ...existingHistory,
    {
      status: targetStatus,
      changedAt: new Date(),
      changedBy: String(actorId || actorRole),
      note: historyNote,
    },
  ];

  const updatedOrder = await prisma.orders.update({
    where: { id: orderId },
    data: updateData,
    include: {
      customer: {
        select: { id: true, name: true, email: true, phone: true, address: true, city: true },
      },
      orderItems: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              title: true,
              price: true,
              Discount: true,
              productImg: true,
              stock: true,
              sizePricing: true,
              CategoryId: true,
            },
          },
        },
      },
    },
  });

  // Restore product stock (per-size when configured) & decrement promo usageCount on cancellation
  if (targetStatus === "CANCELLED") {
    const restoreMap = new Map();
    const touchedCatIds = [];

    for (const item of order.orderItems || []) {
      if (!item.productId || !item.product) continue;
      const qty = Math.max(1, Number(item.quantity) || 1);
      if (item.product.CategoryId) touchedCatIds.push(item.product.CategoryId);

      const state = restoreMap.get(item.productId) || {
        stock: Math.max(0, Math.floor(Number(item.product.stock) || 0)),
        sizePricing: Array.isArray(item.product.sizePricing)
          ? item.product.sizePricing.map((r) => ({ ...r }))
          : null,
      };

      const hasSizeStock =
        state.sizePricing &&
        state.sizePricing.some((t) => t?.stock !== undefined && t?.stock !== null && t?.stock !== "");

      if (hasSizeStock) {
        const rawVar = String(item.variant || "").trim();
        const prefixMatch = rawVar.match(/size\s*:\s*(.+)$/i);
        const extracted = (prefixMatch ? prefixMatch[1] : rawVar).trim().toLowerCase();
        const idx = state.sizePricing.findIndex(
          (t) =>
            String(t?.code || "").trim().toLowerCase() === extracted ||
            String(t?.label || "").trim().toLowerCase() === extracted
        );
        if (idx !== -1) {
          state.sizePricing[idx].stock = Math.max(0, Math.floor(Number(state.sizePricing[idx].stock) || 0)) + qty;
          state.stock = state.sizePricing.reduce(
            (sum, t) => sum + Math.max(0, Math.floor(Number(t?.stock) || 0)),
            0
          );
        } else {
          state.stock += qty;
        }
      } else {
        state.stock += qty;
      }

      restoreMap.set(item.productId, state);
    }

    await Promise.all(
      Array.from(restoreMap.entries()).map(([pid, nextState]) =>
        prisma.products
          .update({
            where: { id: pid },
            data: {
              stock: nextState.stock,
              ...(nextState.sizePricing ? { sizePricing: nextState.sizePricing } : {}),
            },
          })
          .catch(() => {})
      )
    );

    if (restoreMap.size > 0) {
      fastCacheInvalidate();
      const cacheKeys = [
        "products:all",
        "storefront:home",
        "products:new-arrivals",
        "products:trending",
        "products:top-discounted",
        ...Array.from(restoreMap.keys()).map((pid) => `product:${pid}`),
        ...new Set(touchedCatIds.map((cid) => `category:products:${cid}`)),
        ...new Set(touchedCatIds.map((cid) => `products:category:${cid}`)),
      ];
      redis.del(...cacheKeys).catch(() => {});
    }

    if (order.promoCode) {
      prisma.promoCode
        .findUnique({ where: { code: order.promoCode }, select: { usageCount: true } })
        .then((promo) => {
          if (promo && promo.usageCount > 0) {
            return prisma.promoCode.update({
              where: { code: order.promoCode },
              data: { usageCount: { decrement: 1 } },
            });
          }
          return null;
        })
        .catch(() => {});
    }
  }

  await invalidateOrderAndReportCaches(orderId);
  return updatedOrder;
};

export const cancelCustomerOrderService = async ({ orderId, customerId, cancelReason }) => {
  const order = await prisma.orders.findUnique({
    where: { id: orderId },
    select: { id: true, customerId: true, status: true },
  });

  if (!order) {
    const err = new Error("Order not found.");
    err.statusCode = 404;
    throw err;
  }

  if (order.customerId !== customerId) {
    const err = new Error("You are not authorized to cancel this order.");
    err.statusCode = 403;
    throw err;
  }

  if (String(order.status || "PENDING").toUpperCase() !== "PENDING") {
    const err = new Error("Orders can only be cancelled while status is PENDING. Please contact us on WhatsApp.");
    err.statusCode = 400;
    throw err;
  }

  return validateAndTransitionOrderStatus({
    orderId,
    nextStatus: "CANCELLED",
    actorId: customerId,
    actorRole: "Customer",
    cancelReason,
  });
};

export const backfillLegacyOrdersService = async () => {
  const orders = await prisma.orders.findMany({
    orderBy: { createdAt: "asc" },
    include: { orderItems: { select: { price: true, quantity: true } } },
  });

  let updatedCount = 0;
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    const updates = {};
    if (!o.orderNumber) {
      const year = o.createdAt ? new Date(o.createdAt).getFullYear() : new Date().getFullYear();
      updates.orderNumber = `ORD-${year}-${String(i + 1).padStart(6, "0")}`;
    }
    if (!Array.isArray(o.statusHistory) || o.statusHistory.length === 0) {
      updates.statusHistory = [
        {
          status: o.status || "PENDING",
          changedAt: o.createdAt || new Date(),
          changedBy: o.customerId,
          note: "Backfilled order history",
        },
      ];
    }
    if (!o.totalAmount || o.totalAmount === 0) {
      const sub = (o.orderItems || []).reduce((s, it) => s + Number(it.price || 0) * Number(it.quantity || 1), 0);
      const discPct = Number(o.discountPercent || 0);
      const discAmt = discPct > 0 ? Math.round((sub * discPct) / 100) : 0;
      updates.subtotal = Math.round(sub);
      updates.discountAmount = discAmt;
      updates.totalAmount = Math.max(0, Math.round(sub - discAmt));
    }

    if (Object.keys(updates).length > 0) {
      await prisma.orders.update({ where: { id: o.id }, data: updates }).catch(() => {});
      updatedCount++;
    }
  }
  return { totalChecked: orders.length, updatedCount };
};

