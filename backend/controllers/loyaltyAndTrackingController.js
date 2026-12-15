import prisma from "../config/db.js";
import { sendOrderDeliveredToCustomer } from "../services/emailsendService.js";

// 1 Loyalty Point = Rs. 1 discount value; customers earn 2% of order subtotal in points (min 10 pts on orders >= Rs. 1,000)
export const POINT_VALUE_PKR = 1;
export const EARN_RATE_PERCENT = 2;
export const REFERRAL_BONUS_POINTS = 150;

const normalizePhoneDigits = (raw = "") => String(raw || "").replace(/\D/g, "").slice(-10);

export const generateUniqueReferralCode = async (name = "SHAAHM") => {
  const prefix = String(name || "SHAAHM")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase()
    .slice(0, 5)
    .padEnd(4, "X");

  for (let i = 0; i < 8; i++) {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const code = `${prefix}${rand}`;
    const existing = await prisma.customer.findUnique({
      where: { referralCode: code },
      select: { id: true },
    });
    if (!existing) return code;
  }
  return `${prefix}${Date.now().toString().slice(-4)}`;
};

export const calculateOrderPointsEarned = (subtotal = 0) => {
  const cleanSubtotal = Math.max(0, Number(subtotal) || 0);
  if (cleanSubtotal < 500) return 0;
  return Math.max(5, Math.round((cleanSubtotal * EARN_RATE_PERCENT) / 100));
};

/**
 * Awards loyalty points for a newly placed order and optionally gives referral bonus
 * if a valid referral code is supplied on the customer's first order.
 */
export const applyLoyaltyOnOrderCreate = async ({
  customerId,
  orderId,
  orderNumber,
  subtotal,
  pointsRedeemed = 0,
  referralCodeInput = "",
}) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      select: {
        id: true,
        name: true,
        loyaltyPoints: true,
        referralCode: true,
        _count: { select: { orders: true } },
      },
    });
    if (!customer) return { pointsEarned: 0, pointsRedeemed: 0 };

    const ownReferralCode = customer.referralCode || (await generateUniqueReferralCode(customer.name));
    let currentBalance = Number(customer.loyaltyPoints) || 0;

    // Deduct redeemed points if any
    const cleanRedeemed = Math.max(0, Math.min(currentBalance, Math.floor(Number(pointsRedeemed) || 0)));
    if (cleanRedeemed > 0) {
      currentBalance -= cleanRedeemed;
      await prisma.loyaltyTransaction.create({
        data: {
          customerId,
          points: -cleanRedeemed,
          type: "REDEEMED",
          description: `Redeemed ${cleanRedeemed} pts on order ${orderNumber || orderId}`,
          orderId,
        },
      });
    }

    // Calculate earned points on subtotal
    const pointsEarned = calculateOrderPointsEarned(subtotal);
    if (pointsEarned > 0) {
      currentBalance += pointsEarned;
      await prisma.loyaltyTransaction.create({
        data: {
          customerId,
          points: pointsEarned,
          type: "EARNED",
          description: `Earned ${pointsEarned} reward pts (${EARN_RATE_PERCENT}%) from order ${orderNumber || orderId}`,
          orderId,
        },
      });
    }

    // Referral reward on first order if referrer code exists and is not self
    const cleanRefCode = String(referralCodeInput || "").trim().toUpperCase();
    if (cleanRefCode && cleanRefCode !== ownReferralCode && (customer._count?.orders || 0) <= 1) {
      const referrer = await prisma.customer.findUnique({
        where: { referralCode: cleanRefCode },
        select: { id: true, name: true, loyaltyPoints: true },
      });
      if (referrer) {
        await prisma.customer.update({
          where: { id: referrer.id },
          data: { loyaltyPoints: { increment: REFERRAL_BONUS_POINTS } },
        });
        await prisma.loyaltyTransaction.create({
          data: {
            customerId: referrer.id,
            points: REFERRAL_BONUS_POINTS,
            type: "REFERRAL_BONUS",
            description: `Referral bonus (${REFERRAL_BONUS_POINTS} pts) from ${customer.name || "friend"}'s order ${
              orderNumber || orderId
            }`,
            orderId,
          },
        });
      }
    }

    await prisma.customer.update({
      where: { id: customerId },
      data: {
        loyaltyPoints: currentBalance,
        referralCode: ownReferralCode,
      },
    });

    if (pointsEarned > 0 || cleanRedeemed > 0) {
      await prisma.orders.update({
        where: { id: orderId },
        data: {
          loyaltyPointsEarned: pointsEarned,
          loyaltyPointsRedeemed: cleanRedeemed,
        },
      });
    }

    return { pointsEarned, pointsRedeemed: cleanRedeemed, referralCode: ownReferralCode };
  } catch (err) {
    console.warn("applyLoyaltyOnOrderCreate warning:", err.message);
    return { pointsEarned: 0, pointsRedeemed: 0 };
  }
};

/**
 * Returns loyalty wallet summary, referral code, and transaction history for logged-in user.
 */
export const getMyLoyaltyWallet = async (req, res) => {
  try {
    const customerId = req.user?.id;
    if (!customerId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    let customer = await prisma.customer.findUnique({
      where: { id: customerId },
      select: {
        id: true,
        name: true,
        loyaltyPoints: true,
        referralCode: true,
        loyaltyTransactions: {
          orderBy: { createdAt: "desc" },
          take: 25,
        },
      },
    });

    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found." });
    }

    if (!customer.referralCode) {
      const code = await generateUniqueReferralCode(customer.name);
      customer = await prisma.customer.update({
        where: { id: customerId },
        data: { referralCode: code },
        select: {
          id: true,
          name: true,
          loyaltyPoints: true,
          referralCode: true,
          loyaltyTransactions: {
            orderBy: { createdAt: "desc" },
            take: 25,
          },
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        pointsBalance: customer.loyaltyPoints || 0,
        pointValuePkr: POINT_VALUE_PKR,
        earnRatePercent: EARN_RATE_PERCENT,
        referralBonusPoints: REFERRAL_BONUS_POINTS,
        referralCode: customer.referralCode,
        transactions: customer.loyaltyTransactions || [],
      },
    });
  } catch (err) {
    console.error("getMyLoyaltyWallet error:", err.message);
    return res.status(500).json({ success: false, message: "Failed to load loyalty wallet." });
  }
};

/**
 * Public Order Tracking endpoint: Customer can track an order using Order Number (ORD-2026-...)
 * and Phone Number without logging in.
 */
export const trackOrderPublic = async (req, res) => {
  try {
    const rawOrderNum = String(req.query?.orderNumber || "").trim().toUpperCase();
    const rawPhone = String(req.query?.phone || "").trim();

    if (!rawOrderNum || !rawPhone) {
      return res.status(400).json({
        success: false,
        message: "Please enter both your Order Number (e.g. ORD-2026-000001) and Phone Number.",
      });
    }

    const inputPhoneDigits = normalizePhoneDigits(rawPhone);
    if (inputPhoneDigits.length < 7) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number.",
      });
    }

    const order = await prisma.orders.findFirst({
      where: {
        OR: [
          { orderNumber: { equals: rawOrderNum } },
          { id: { equals: rawOrderNum } },
        ],
      },
      include: {
        customer: {
          select: { name: true, phone: true, city: true },
        },
        orderItems: {
          include: {
            product: {
              select: { id: true, name: true, title: true, productImg: true },
            },
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "No order found matching that Order Number and Phone Number.",
      });
    }

    const shippingPhoneDigits = normalizePhoneDigits(order.shippingAddress?.phone || "");
    const customerPhoneDigits = normalizePhoneDigits(order.customer?.phone || "");

    const phoneMatches =
      (shippingPhoneDigits && shippingPhoneDigits === inputPhoneDigits) ||
      (customerPhoneDigits && customerPhoneDigits === inputPhoneDigits);

    if (!phoneMatches) {
      return res.status(404).json({
        success: false,
        message: "Order Number and Phone Number do not match our records.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: order.id,
        orderNumber: order.orderNumber || order.id,
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        deliveryCharges: order.deliveryCharges,
        totalAmount: order.totalAmount,
        courierName: order.courierName,
        trackingNumber: order.trackingNumber,
        shippedAt: order.shippedAt,
        deliveredAt: order.deliveredAt,
        cancelledAt: order.cancelledAt,
        cancelReason: order.cancelReason,
        statusHistory: Array.isArray(order.statusHistory) ? order.statusHistory : [],
        shippingAddress: {
          fullName: order.shippingAddress?.fullName || order.customer?.name || "Customer",
          city: order.shippingAddress?.city || order.customer?.city || "",
          province: order.shippingAddress?.province || "",
        },
        createdAt: order.createdAt,
        items: (order.orderItems || []).map((item) => ({
          id: item.id,
          title: item.product?.title || item.product?.name || "Dress",
          productImg: item.product?.productImg || "",
          variant: item.variant || "",
          quantity: item.quantity,
          price: item.price,
        })),
      },
    });
  } catch (err) {
    console.error("trackOrderPublic error:", err.message);
    return res.status(500).json({ success: false, message: "Unable to track order right now." });
  }
};
