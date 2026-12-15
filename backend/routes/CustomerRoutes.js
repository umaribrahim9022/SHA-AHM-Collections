import express from "express";
import { AuthMiddleware, AdminMiddleware, OptionalAuthMiddleware } from "../middlewares/UserAuthMiddleware.js";
import {
  createProduct,
  uploadImage,
  updateProduct,
  deleteProduct,
  toggleProductTrending,
  getAllProducts,
  getStorefrontHome,
  getNewArrivals,
  getTrendingProducts,
  getTopDiscountedProducts,
  searchProductsController,
  getProductById,
  getProductSharePreview,
  subscribeStockAlert,
} from "../controllers/productController.js";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  getAllCategories,
  getCategoryProductsRest,
  getProductsByCategory,
} from "../controllers/categoryController.js";
import {
  createOrder,
  addOrderItem,
  getOrderDetails,
  gumroadWebhook,
  getAllOrdersWithPaging,
  createCheckoutSession,
  updateOrderStatus,
  cancelMyOrder,
  downloadOrderInvoice,
  deleteOrder,
} from "../controllers/orderController.js";
import {
  createPromoCode,
  getAllPromoCodes,
  togglePromoCode,
  deletePromoCode,
  validatePromoCode,
} from "../controllers/promoController.js";
import {
  getAllAdmins,
  convertToAdmin,
  findCustomerByEmail,
  getOverview,
  toggleWishlist,
  getAllCustomers,
  createCustomerByAdmin,
  deleteCustomer,
  toggleCustomerRole,
  subscribeNewsletter,
  getNewsletterSubscribers,
  sendNewsletterBroadcast,
} from "../controllers/adminController.js";
import { chatbot, indexProducts } from "../controllers/charbotController.js";
import { getPopupSettings, updatePopupSettings } from "../controllers/PopupController.js";
import {
  syncAbandonedCart,
  getAllAbandonedCarts,
  sendManualCartReminder,
  markCartWhatsappFollowed,
} from "../controllers/abandonedCartController.js";
import {
  getMyLoyaltyWallet,
  trackOrderPublic,
} from "../controllers/loyaltyAndTrackingController.js";

const router = express.Router();

// ─── Products (Admin & Public) ────────────────────────────────────────────────
router.post("/upload-image", AuthMiddleware, AdminMiddleware, uploadImage);
router.post("/createProduct", AuthMiddleware, AdminMiddleware, createProduct);
router.put("/products/:id", AuthMiddleware, AdminMiddleware, updateProduct);
router.delete("/products/:id", AuthMiddleware, AdminMiddleware, deleteProduct);
router.patch("/products/:id/toggle-trending", AuthMiddleware, AdminMiddleware, toggleProductTrending);

router.get('/guest/products', getAllProducts);
router.get('/storefront/home', getStorefrontHome);
router.get('/categories/:id/products', getCategoryProductsRest);
router.get('/product/:id', getProductById);
router.post('/products/:id/stock-alert', subscribeStockAlert);
router.get('/share/product/:id', getProductSharePreview);
router.get('/products/new-arrivals', getNewArrivals);
router.get('/products/trending', getTrendingProducts);
router.get('/products/top-discounted', getTopDiscountedProducts);
router.get("/products/search", searchProductsController);
router.post('/category', getProductsByCategory);
router.get('/orders/track', trackOrderPublic);
router.get('/loyalty/me', AuthMiddleware, getMyLoyaltyWallet);

// ─── Categories (Admin & Public) ──────────────────────────────────────────────
router.post('/createCategories', AuthMiddleware, AdminMiddleware, createCategory);
router.put('/categories/:id', AuthMiddleware, AdminMiddleware, updateCategory);
router.delete('/categories/:id', AuthMiddleware, AdminMiddleware, deleteCategory);
router.get('/categories', getAllCategories);

// ─── Orders (Login Required) ──────────────────────────────────────────────────
router.post('/createOrders', AuthMiddleware, createOrder);
router.post('/createOrderItems', AuthMiddleware, addOrderItem);
router.get('/orders/:orderId', AuthMiddleware, getOrderDetails);
router.get('/orders/:id/invoice', AuthMiddleware, downloadOrderInvoice);
router.get('/admin/orders/:id/invoice', AuthMiddleware, AdminMiddleware, downloadOrderInvoice);
router.patch('/orders/:id/cancel', AuthMiddleware, cancelMyOrder);
router.post('/orders', AuthMiddleware, createOrder);
router.get('/orders-all', AuthMiddleware, AdminMiddleware, getAllOrdersWithPaging);
router.patch('/orders/:id/status', AuthMiddleware, AdminMiddleware, updateOrderStatus);
router.patch('/admin/orders/:id/status', AuthMiddleware, AdminMiddleware, updateOrderStatus);
router.delete('/orders/:id', AuthMiddleware, AdminMiddleware, deleteOrder);

// ─── Wishlist & Checkout ──────────────────────────────────────────────────────
router.post('/wishlist/toggle', AuthMiddleware, toggleWishlist);
router.post('/cart/sync', AuthMiddleware, syncAbandonedCart);
router.get('/admin/abandoned-carts', AuthMiddleware, AdminMiddleware, getAllAbandonedCarts);
router.post('/admin/abandoned-carts/:id/send-email', AuthMiddleware, AdminMiddleware, sendManualCartReminder);
router.patch('/admin/abandoned-carts/:id/whatsapp-followed', AuthMiddleware, AdminMiddleware, markCartWhatsappFollowed);
router.post('/checkout', AuthMiddleware, createCheckoutSession);
router.post('/gumroad-webhook', gumroadWebhook);

// ─── Admin Users & Customer Management ────────────────────────────────────────
router.get('/customers-all', AuthMiddleware, AdminMiddleware, getAllCustomers);
router.post('/customers/create', AuthMiddleware, AdminMiddleware, createCustomerByAdmin);
router.delete('/customers/:id', AuthMiddleware, AdminMiddleware, deleteCustomer);
router.patch('/customers/:id/toggle-role', AuthMiddleware, AdminMiddleware, toggleCustomerRole);

router.get('/admins', AuthMiddleware, AdminMiddleware, getAllAdmins);
router.patch('/customers/:id/make-admin', AuthMiddleware, AdminMiddleware, convertToAdmin);
router.get('/customers/search', AuthMiddleware, AdminMiddleware, findCustomerByEmail);
router.get('/overview', AuthMiddleware, AdminMiddleware, getOverview);

// ─── AI Chat & Search Index ───────────────────────────────────────────────────
router.post("/index-products", AuthMiddleware, AdminMiddleware, indexProducts);
router.post("/chat", chatbot);
router.post("/newsletter/subscribe", subscribeNewsletter);
router.get("/newsletter/subscribers", AuthMiddleware, AdminMiddleware, getNewsletterSubscribers);
router.post("/newsletter/broadcast", AuthMiddleware, AdminMiddleware, sendNewsletterBroadcast);

// ─── Promotion Codes ──────────────────────────────────────────────────────────
router.get("/promo-codes", AuthMiddleware, AdminMiddleware, getAllPromoCodes);
router.post("/promo-codes", AuthMiddleware, AdminMiddleware, createPromoCode);
router.patch("/promo-codes/:id/toggle", AuthMiddleware, AdminMiddleware, togglePromoCode);
router.delete("/promo-codes/:id", AuthMiddleware, AdminMiddleware, deletePromoCode);
router.post("/promo-codes/validate", validatePromoCode);

// ─── Storefront Popup Manager ─────────────────────────────────────────────────
router.get("/popup-settings", getPopupSettings);
router.put("/popup-settings", AuthMiddleware, AdminMiddleware, updatePopupSettings);

export default router;
