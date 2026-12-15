import redis from "../config/redisClients.js";
import { fastCacheInvalidate } from "../utils/fastCache.js";
import prisma from "../config/db.js";
import {
  createOrderService,
  createOrderItemService,
  getOrderDetailsService,
  getAllOrdersWithPagingService,
  processGumroadWebhookService,
  createCheckoutSessionService,
  deleteOrderService,
} from "../services/CustomerServives.js";
import {
  validateAndTransitionOrderStatus,
  cancelCustomerOrderService,
  invalidateOrderAndReportCaches,
} from "../services/orderTrackingService.js";
import { applyLoyaltyOnOrderCreate } from "./loyaltyAndTrackingController.js";
import { generateOrderInvoicePdfBuffer } from "../utils/pdfInvoice.js";
import {
  sendNewOrderAdminNotification,
  sendOrderPlacedCustomerEmail,
  sendOrderConfirmationToCustomer,
  sendOrderCancellationToCustomer,
  sendOrderShippedToCustomer,
  sendOrderDeliveredToCustomer,
  sendOrderCancelledAdminAlert,
} from "../services/emailsendService.js";

export const addOrderItem = async (req, res) => {
  try {
    const { orderId, productId, quantity, price } = req.body;

    if (!orderId || !productId || !quantity || !price) {
      return res.status(400).json({ message: "All fields are required." });
    }
    if (quantity <= 0) {
      return res.status(400).json({ message: "Quantity must be greater than 0." });
    }
    if (price <= 0) {
      return res.status(400).json({ message: "Price must be greater than 0." });
    }

    const orderItem = await createOrderItemService(orderId, productId, quantity, price);
    return res.status(201).json({ message: "Order item added successfully.", orderItem });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to add order item." });
  }
};

export const getOrderDetails = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!orderId) {
      return res.status(400).json({ success: false, message: "Order ID is required." });
    }

    const cacheKey = `order:${orderId}`;
    const cachedOrder = await redis.get(cacheKey);
    if (cachedOrder) {
      return res.status(200).json({
        success: true,
        source: "redis",
        message: "Order details retrieved successfully.",
        data: JSON.parse(cachedOrder),
      });
    }

    const order = await getOrderDetailsService(orderId);
    const orderData = {
      order: {
        id: order.id,
        customer: order.customer,
        completed: order.completed,
        createdAt: order.createdAt,
        totalAmount: order.totalAmount,
        items: order.orderItems.map((item) => ({
          id: item.id,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.price * item.quantity,
          product: {
            id: item.product.id,
            name: item.product.name,
            title: item.product.title,
            description: item.product.description,
            price: item.product.price,
            category: item.product.category,
          },
        })),
      },
    };

    await redis.set(cacheKey, JSON.stringify(orderData), "EX", 300);

    return res.status(200).json({
      success: true,
      source: "database",
      message: "Order details retrieved successfully.",
      data: orderData,
    });
  } catch (error) {
    if (error.message === "Order not found") {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to get order details." });
  }
};

export const createOrder = async (req, res) => {
  try {
    const {
      items,
      paymentMethod,
      customerDetails,
      promoCode,
      deliveryCharges,
      pointsToRedeem = 0,
      referralCode = "",
    } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "Order items are required." });
    }

    const customerId = req.user?.id;
    const role = req.role || "Customer";

    if (!customerId) {
      return res.status(401).json({
        success: false,
        message: "Please login first to place an order.",
      });
    }

    const order = await createOrderService(
      customerId,
      items,
      role,
      promoCode,
      customerDetails || {},
      paymentMethod || "COD",
      deliveryCharges || 0,
      { pointsToRedeem, referralCode }
    );

    await invalidateOrderAndReportCaches(order?.id);

    const loyaltySummary = order?.id
      ? await applyLoyaltyOnOrderCreate({
          customerId,
          orderId: order.id,
          orderNumber: order.orderNumber,
          subtotal: order.subtotal,
          pointsRedeemed: pointsToRedeem,
          referralCodeInput: referralCode,
        })
      : null;

    if (order && typeof order === "object") {
      const methodLabel = paymentMethod || "Cash on Delivery";
      sendNewOrderAdminNotification(order, customerDetails, methodLabel).catch((mailErr) => {
        console.warn("⚠️ Admin order notification email failed:", mailErr.message);
      });
      sendOrderPlacedCustomerEmail(
        order,
        customerDetails,
        methodLabel,
        req.user?.email || "",
        items
      ).catch((mailErr) => {
        console.warn("⚠️ Customer order confirmation email failed:", mailErr.message);
      });
    }

    return res.status(201).json({
      success: true,
      message:
        paymentMethod === "COD"
          ? "Cash on delivery order created successfully."
          : "Order created successfully.",
      data: order && typeof order === "object" ? { ...order, loyalty: loyaltySummary } : order,
    });
  } catch (error) {
    console.error("Create Order Error:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to create order." });
  }
};

export const getAllOrdersWithPaging = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;

    const cacheKey = `orders:page:${page}:limit:${limit}`;
    const cachedOrders = await redis.get(cacheKey);
    if (cachedOrders) {
      return res.status(200).json({
        success: true,
        source: "redis",
        message: "Orders retrieved successfully.",
        data: JSON.parse(cachedOrders),
      });
    }

    const result = await getAllOrdersWithPagingService(page, limit);
    await redis.set(cacheKey, JSON.stringify(result), "EX", 300);

    return res.status(200).json({
      success: true,
      source: "database",
      message: "Orders retrieved successfully.",
      data: result,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to retrieve orders." });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const { id } = req.params;
    const { status, reason, cancelReason, courierName, trackingNumber, adminOverride, note } = req.body || {};
    if (!status) {
      return res.status(400).json({ success: false, message: "Status is required." });
    }

    const cleanReason = String(cancelReason || reason || "").trim();
    const updatedOrder = await validateAndTransitionOrderStatus({
      orderId: id,
      nextStatus: status,
      actorId: req.user?.id || "Admin",
      actorRole: "Admin",
      courierName,
      trackingNumber,
      cancelReason: cleanReason,
      adminOverride: Boolean(adminOverride),
      note,
    });

    const upperStatus = String(status).toUpperCase();
    if (upperStatus === "CONFIRMED") {
      sendOrderConfirmationToCustomer(updatedOrder).catch((mailErr) => {
        console.warn("⚠️ Failed to send order confirmation to customer:", mailErr.message);
      });
    } else if (upperStatus === "SHIPPED") {
      sendOrderShippedToCustomer(updatedOrder).catch((mailErr) => {
        console.warn("⚠️ Failed to send shipped email to customer:", mailErr.message);
      });
    } else if (upperStatus === "DELIVERED") {
      sendOrderDeliveredToCustomer(updatedOrder).catch((mailErr) => {
        console.warn("⚠️ Failed to send delivered email to customer:", mailErr.message);
      });
    } else if (upperStatus === "CANCELLED") {
      sendOrderCancellationToCustomer(updatedOrder, cleanReason).catch((mailErr) => {
        console.warn("⚠️ Failed to send order cancellation to customer:", mailErr.message);
      });
    }

    return res.status(200).json({
      success: true,
      message:
        upperStatus === "CONFIRMED"
          ? "Order confirmed and invoice PDF sent to customer!"
          : `Order status updated to ${upperStatus}.`,
      data: updatedOrder,
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update order status.",
    });
  }
};

export const cancelMyOrder = async (req, res) => {
  try {
    const customerId = req.user?.id;
    if (!customerId) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const { id } = req.params;
    const cancelReason = String(req.body?.cancelReason || req.body?.reason || "").trim();
    if (!cancelReason) {
      return res.status(400).json({ success: false, message: "Please select or enter a cancellation reason." });
    }

    const updatedOrder = await cancelCustomerOrderService({
      orderId: id,
      customerId,
      cancelReason,
    });

    sendOrderCancellationToCustomer(updatedOrder, cancelReason).catch(() => {});
    sendOrderCancelledAdminAlert(updatedOrder, cancelReason).catch(() => {});

    return res.status(200).json({
      success: true,
      message: "Your order has been cancelled.",
      data: updatedOrder,
    });
  } catch (error) {
    console.error("Error cancelling customer order:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to cancel order.",
    });
  }
};

export const downloadOrderInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || !/^[a-fA-F0-9]{24}$/.test(id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }

    const order = await prisma.orders.findUnique({
      where: { id },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true, address: true, city: true },
        },
        orderItems: {
          include: {
            product: {
              select: { id: true, name: true, title: true, price: true, Discount: true, productImg: true },
            },
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const isAdminRoute = req.originalUrl.includes("/admin/");
    if (isAdminRoute) {
      if (req.role !== "Admin") {
        return res.status(403).json({ success: false, message: "Access denied. Admins only." });
      }
    } else if (req.role !== "Admin" && order.customerId !== req.user?.id) {
      return res.status(403).json({ success: false, message: "Access denied. You can only download your own invoices." });
    }

    const pdfBuffer = await generateOrderInvoicePdfBuffer(order);
    const invLabel = order.orderNumber
      ? order.orderNumber.replace(/^ORD-/, "INV-")
      : `INV-${String(order.id).slice(-8).toUpperCase()}`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${invLabel}.pdf"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error("Error generating invoice PDF:", error);
    return res.status(500).json({ success: false, message: "Failed to generate PDF invoice." });
  }
};

export const deleteOrder = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const { id } = req.params;
    const deleted = await deleteOrderService(id);

    await invalidateOrderAndReportCaches(id);

    return res.status(200).json({
      success: true,
      message: "Order deleted successfully.",
      data: deleted,
    });
  } catch (error) {
    console.error("Error deleting order:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to delete order." });
  }
};

export const createCheckoutSession = async (req, res) => {
  try {
    const { orderId, totalAmount, items } = req.body;
    const sessionData = await createCheckoutSessionService({ orderId, totalAmount, items });
    return res.status(200).json({ success: true, ...sessionData });
  } catch (error) {
    console.error("Checkout Session Error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const gumroadWebhook = async (req, res) => {
  try {
    const result = await processGumroadWebhookService(req.body);
    return res.status(200).json(result);
  } catch (err) {
    console.error(`❌ Gumroad Webhook Error: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
};

