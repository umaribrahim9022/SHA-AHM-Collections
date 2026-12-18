import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  X, 
  Trash2, 
  Loader2, 
  ArrowLeft, 
  CheckCircle2, 
  Truck, 
  MessageCircle, 
  CreditCard, 
  MapPin, 
  Phone, 
  Mail,
  User, 
  ShoppingBag,
  Tag,
  Sparkles,
  Check,
  Copy,
  Upload
} from 'lucide-react';
import axios from 'axios';
import { API_BASE } from '../utils/apiClient';
import { trackInitiateCheckout, trackPurchase } from '../utils/analytics';
import { removeFromCart, updateQuantity, clearCart } from '../Slice/CartSlice.js';

const PRIMARY_WHATSAPP = '923371527111';
const GUMROAD_DEFAULT_URL = 'https://shaahm.gumroad.com';
const ADVANCE_BANK_ACCOUNTS = {
  bankName: import.meta.env.VITE_BANK_NAME || 'MCB Islamic Bank',
  bankTitle: import.meta.env.VITE_BANK_TITLE || 'Sha Ahm Collections',
  iban: import.meta.env.VITE_BANK_IBAN || 'PK00MCIB0000000000000000',
  accountNumber: import.meta.env.VITE_BANK_ACCOUNT || 'Contact WhatsApp 0337-1527111',
  easypaisaName: import.meta.env.VITE_EASYPAISA_NAME || 'Sha Ahm Collections',
  easypaisaNumber: import.meta.env.VITE_EASYPAISA_NUMBER || '0337-1527111',
};
const FREE_SHIPPING_THRESHOLD = 5000; // Rs. 5,000+ order unlocks FREE Delivery nationwide
const TWIN_CITIES_SHIPPING_FEE = 180; // Islamabad & Rawalpindi (Rs. 150–200 bracket)
const OTHER_CITIES_SHIPPING_FEE = 280; // Lahore, Karachi & other cities (Rs. 250–300 bracket)

const POPULAR_PAKISTAN_CITIES = [
  'Islamabad',
  'Rawalpindi',
  'Lahore',
  'Karachi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Sialkot',
  'Gujranwala',
  'Quetta',
  'Bahawalpur',
  'Sargodha',
  'Hyderabad',
  'Abbottabad',
];

const isTwinCity = (city = '') => {
  const normalized = String(city || '').trim().toLowerCase();
  if (!normalized) return false;
  return ['islamabad', 'isb', 'rawalpindi', 'rwp', 'pindi', 'chaklala', 'taxila', 'wah'].some((alias) =>
    normalized.includes(alias)
  );
};

const getShippingCalculation = ({ subtotal = 0, city = '' }) => {
  const cleanSubtotal = Math.max(0, Number(subtotal) || 0);
  const amountRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - cleanSubtotal);
  const isFreeShipping = cleanSubtotal >= FREE_SHIPPING_THRESHOLD && cleanSubtotal > 0;
  const twin = isTwinCity(city);
  const baseCityRate = twin ? TWIN_CITIES_SHIPPING_FEE : OTHER_CITIES_SHIPPING_FEE;
  const deliveryCharges = cleanSubtotal === 0 ? 0 : isFreeShipping ? 0 : baseCityRate;
  const progressPercent = Math.min(100, Math.round((cleanSubtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return { amountRemaining, isFreeShipping, twin, baseCityRate, deliveryCharges, progressPercent };
};

const CartDrawer = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cartItems = useSelector((state) => state.cart.items);
  const user = useSelector((state) => state.auth?.user || state.user?.user);
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);

  // Views: 'cart' | 'checkout' | 'success'
  const [view, setView] = useState('cart');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Payment method selection: 'cod' | 'advance' | 'whatsapp'
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const selectedWhatsApp = PRIMARY_WHATSAPP;

  // Advance Payment (MCB Islamic or Easypaisa) slip & transaction ID states
  const [advanceChannel, setAdvanceChannel] = useState('MCB Islamic');
  const [transactionId, setTransactionId] = useState('');
  const [receiptDataUrl, setReceiptDataUrl] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');
  const [copiedField, setCopiedField] = useState('');

  // Delivery form states (auto-filled from saved profile)
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerAddress, setCustomerAddress] = useState(user?.address || '');
  const [customerCity, setCustomerCity] = useState(user?.city || '');
  const [orderNotes, setOrderNotes] = useState('');
  const [syncedUserId, setSyncedUserId] = useState(user?.id || null);

  if ((user?.id || null) !== syncedUserId) {
    setSyncedUserId(user?.id || null);
    if (user) {
      if (!customerName && user.name) setCustomerName(user.name);
      if (!customerEmail && user.email) setCustomerEmail(user.email);
      if (!customerPhone && user.phone) setCustomerPhone(user.phone);
      if (!customerAddress && user.address) setCustomerAddress(user.address);
      if (!customerCity && user.city) setCustomerCity(user.city);
    }
  }

  // Last completed order details
  const [completedOrder, setCompletedOrder] = useState(null);

  // Promotion Code states
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setView('cart');
        setErrorMessage('');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Sync logged-in customer's cart items to backend for Abandoned Cart Recovery
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    const syncTimer = setTimeout(() => {
      axios
        .post(
          `${API_BASE}/cart/sync`,
          {
            items: cartItems.map((item) => ({
              id: item.id,
              title: item.title || item.name,
              variant: item.variant || '',
              price: Number(item.price) || 0,
              quantity: Number(item.quantity) || 1,
              productImg: item.productImg || '',
            })),
          },
          { withCredentials: true, _skipAuthLogout: true }
        )
        .catch(() => {});
    }, 1500);
    return () => clearTimeout(syncTimer);
  }, [cartItems, isAuthenticated, user?.id]);

  const total = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const discountAmount = appliedPromo
    ? Math.round((total * appliedPromo.discountPercent) / 100)
    : 0;
  const discountedSubtotal = Math.max(0, total - discountAmount);
  const totalQuantity = cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

  const shippingInfo = getShippingCalculation({
    subtotal: discountedSubtotal,
    city: customerCity,
    itemCount: totalQuantity,
  });
  const deliveryCharges = shippingInfo.deliveryCharges;
  const finalTotal = Math.max(0, discountedSubtotal + deliveryCharges);

  const handleApplyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError('Please enter a promotion code.');
      return;
    }
    setPromoError('');
    setIsApplyingPromo(true);
    try {
      const backendUrl = API_BASE;
      const res = await axios.post(`${backendUrl}/promo-codes/validate`, {
        code,
        subtotal: total,
      });
      if (res.data?.success && res.data?.data?.promo) {
        setAppliedPromo(res.data.data.promo);
        setPromoInput(res.data.data.promo.code);
      }
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err.response?.data?.message || 'Invalid promotion code.');
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput('');
    setPromoError('');
  };

  const formatWhatsAppMessage = (orderId = '') => {
    let msg = `Salam ShaAhm Collections!\nI would like to place an order from your website.\n\n`;
    if (orderId) {
      msg += `*Order ID:* #${orderId}\n`;
    }
    msg += `*Payment Method:* ${paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'Direct WhatsApp Order'}\n\n`;
    msg += `*Items Ordered:*\n`;
    cartItems.forEach((item, index) => {
      const variantTag = item.variant ? ` [${item.variant}]` : '';
      msg += `${index + 1}. ${item.title || item.name}${variantTag} x${item.quantity} - Rs. ${(item.price * item.quantity).toLocaleString()}\n`;
    });
    msg += `\n*Subtotal:* Rs. ${Math.round(total).toLocaleString()}\n`;
    if (appliedPromo) {
      msg += `*Promo Applied (${appliedPromo.code} - ${appliedPromo.discountPercent}% OFF):* -Rs. ${discountAmount.toLocaleString()}\n`;
    }
    msg += `*Delivery Charges${customerCity ? ` (${customerCity})` : ''}:* ${
      deliveryCharges === 0 ? 'FREE' : `Rs. ${deliveryCharges.toLocaleString()}`
    }\n`;
    msg += `*Final Payable Total:* Rs. ${Math.round(finalTotal).toLocaleString()}\n\n`;
    msg += `*Customer Details:*\n`;
    msg += `• Name: ${customerName || user?.name || 'Customer'}\n`;
    if (customerEmail) msg += `• Email: ${customerEmail}\n`;
    if (customerPhone) msg += `• Phone: ${customerPhone}\n`;
    if (customerAddress) msg += `• Address: ${customerAddress}${customerCity ? `, ${customerCity}` : ''}\n`;
    if (orderNotes) msg += `• Notes: ${orderNotes}\n`;
    msg += `\nPlease confirm my order. Thank you!`;
    return encodeURIComponent(msg);
  };

  const requireLoginForPurchase = () => {
    if (!isAuthenticated) {
      toast.error('Please login first to buy products.');
      onClose?.();
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleOpenWhatsAppDirect = () => {
    if (!requireLoginForPurchase()) return;
    const waUrl = `https://wa.me/${selectedWhatsApp}?text=${formatWhatsAppMessage()}`;
    window.open(waUrl, '_blank');
  };

  const handleCopyValue = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      toast.success(`${label} copied`);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      toast.info(value);
    }
  };

  const handleReceiptFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please upload a valid receipt screenshot image (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrorMessage('Receipt screenshot must be under 4 MB.');
      return;
    }
    setErrorMessage('');
    setReceiptFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReceiptDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCheckoutSubmit = async (e) => {
    if (e) e.preventDefault();
    if (cartItems.length === 0) return;
    if (!requireLoginForPurchase()) return;
    setErrorMessage('');
    trackInitiateCheckout(cartItems, finalTotal);

    const backendUrl = API_BASE;

    // 1. WhatsApp Instant Order Option
    if (paymentMethod === 'whatsapp') {
      handleOpenWhatsAppDirect();
      // Sync order record in backend if user is authenticated or provided contact details
      if (isAuthenticated || (customerEmail && customerName)) {
        try {
          await axios.post(
            `${backendUrl}/createOrders`,
            {
              customerId: user?.id,
              items: cartItems.map((item) => ({
                productId: item.id,
                variant: item.variant || undefined,
                quantity: item.quantity,
                price: item.price,
                title: item.title,
              })),
              paymentMethod: 'WHATSAPP',
              promoCode: appliedPromo?.code || undefined,
              deliveryCharges,
              customerDetails: {
                name: customerName,
                email: customerEmail.trim(),
                phone: customerPhone,
                city: customerCity.trim(),
                address: `${customerAddress}${customerCity ? `, ${customerCity}` : ''}`,
                notes: orderNotes,
              },
            },
            { withCredentials: true, _skipAuthLogout: true }
          );
        } catch (err) {
          console.warn('Backend order sync skipped for WhatsApp order:', err);
        }
      }
      return;
    }

    // 2. Gumroad Checkout Option
    if (paymentMethod === 'gumroad') {
      const gumroadUrl = import.meta.env.VITE_GUMROAD_URL || GUMROAD_DEFAULT_URL;
      window.open(gumroadUrl, '_blank');
      return;
    }

    // 3. Cash on Delivery (COD) & Advance Payment Validation
    if (paymentMethod === 'cod' || paymentMethod === 'advance') {
      if (!customerName.trim()) {
        setErrorMessage('Please enter your full name for delivery.');
        return;
      }
      if (!customerEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
        setErrorMessage('Please enter a valid email address.');
        return;
      }
      if (!customerPhone.trim() || customerPhone.trim().length < 10) {
        setErrorMessage('Please enter a valid Pakistani phone number (e.g. 03371527111).');
        return;
      }
      if (!customerCity.trim()) {
        setErrorMessage('Please select or enter your delivery city so shipping charges can be calculated.');
        return;
      }
      if (!customerAddress.trim()) {
        setErrorMessage('Please enter your complete delivery address.');
        return;
      }
      if (paymentMethod === 'advance' && !transactionId.trim() && !receiptDataUrl) {
        setErrorMessage('Please enter a Transaction ID / TID or upload a payment receipt screenshot for Advance Payment.');
        return;
      }
    }

    try {
      setIsProcessing(true);

      const combinedNotes =
        paymentMethod === 'advance'
          ? [
              `Advance Channel: ${advanceChannel}`,
              transactionId.trim() ? `TID: ${transactionId.trim()}` : '',
              receiptDataUrl ? `Receipt Attached: ${receiptFileName || 'screenshot'}` : '',
              orderNotes.trim() ? `Notes: ${orderNotes.trim()}` : '',
            ]
              .filter(Boolean)
              .join(' | ')
          : orderNotes;

      const orderPayload = {
        customerId: user?.id,
        items: cartItems.map((item) => ({
          productId: item.id,
          variant: item.variant || undefined,
          quantity: item.quantity,
          price: item.price,
          title: item.title,
        })),
        totalAmount: finalTotal,
        deliveryCharges,
        promoCode: appliedPromo?.code || undefined,
        paymentMethod: paymentMethod === 'advance' ? 'ADVANCE' : 'COD',
        ...(paymentMethod === 'advance'
          ? {
              advancePayment: {
                channel: advanceChannel,
                transactionId: transactionId.trim(),
                receiptDataUrl: receiptDataUrl || undefined,
                receiptFileName: receiptFileName || undefined,
              },
            }
          : {}),
        customerDetails: {
          name: customerName,
          email: customerEmail.trim(),
          phone: customerPhone,
          city: customerCity.trim(),
          address: `${customerAddress}${customerCity ? `, ${customerCity}` : ''}`,
          notes: combinedNotes,
        },
      };

      // Create Order in Backend
      const createOrderRes = await axios.post(`${backendUrl}/createOrders`, orderPayload, {
        withCredentials: true,
      });

      const orderData = createOrderRes.data?.data || createOrderRes.data?.order || createOrderRes.data;
      const orderId = orderData.id || orderData._id;

      if (!orderId) {
        throw new Error('Order creation failed: Missing Order ID');
      }

      // Success for COD & Advance Payment orders
      trackPurchase(orderId, cartItems, finalTotal);
      setCompletedOrder({
        id: orderId,
        total: finalTotal,
        deliveryCharges,
        paymentMethod: paymentMethod === 'advance' ? `Advance (${advanceChannel})` : 'Cash on Delivery (Pending)',
        transactionId: paymentMethod === 'advance' ? transactionId.trim() : '',
        promoCode: appliedPromo?.code || null,
        discountPercent: appliedPromo?.discountPercent || 0,
        name: customerName,
        email: customerEmail.trim(),
        phone: customerPhone,
        address: `${customerAddress}${customerCity ? `, ${customerCity}` : ''}`,
      });

      setAppliedPromo(null);
      setPromoInput('');
      setPromoError('');
      setTransactionId('');
      setReceiptDataUrl('');
      setReceiptFileName('');
      dispatch(clearCart());
      setView('success');

    } catch (error) {
      console.error('Checkout error:', error);
      const msg = error.response?.data?.message || error.message || 'Something went wrong during checkout.';
      if (error.response?.status === 401) {
        setErrorMessage('Please log in to place an automated order, or use the "Order via WhatsApp" button below for instant checkout!');
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCloseModal = () => {
    setView('cart');
    setErrorMessage('');
    onClose();
  };

  return (
    <>
      {/* Dark overlay behind drawer */}
      <div
        onClick={handleCloseModal}
        className={`fixed inset-0 bg-black/50 backdrop-blur-xs z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Sliding Drawer */}
      <aside
        className={`fixed top-0 right-0 h-[100dvh] w-full max-w-md bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="h-16 flex items-center justify-between px-4 sm:px-5 border-b border-[#E5E7EB] bg-[#FAF9F6] shrink-0">
          <div className="flex items-center gap-2">
            {view !== 'cart' && view !== 'success' && (
              <button
                onClick={() => {
                  setView('cart');
                  setErrorMessage('');
                }}
                className="p-1.5 -ml-1 text-gray-600 hover:text-black hover:bg-gray-100 rounded-lg transition-colors"
                title="Back to cart"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                {view === 'cart' && 'Your Shopping Bag'}
                {view === 'checkout' && 'Checkout & Payment'}
                {view === 'success' && 'Order Placed!'}
              </h2>
              {view === 'cart' && (
                <p className="text-[11px] text-gray-500">
                  {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'} in cart
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            aria-label="Close shopping bag"
            onClick={handleCloseModal}
            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ---------------- FREE SHIPPING PROGRESS BAR (AOV BOOSTER) ---------------- */}
        {view !== 'success' && cartItems.length > 0 && (
          <div className="px-4 sm:px-5 py-3 bg-gradient-to-r from-orange-50 via-amber-50/80 to-emerald-50/60 border-b border-orange-200/70">
            <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
              {shippingInfo.isFreeShipping ? (
                <span className="font-extrabold text-emerald-700 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                  Congratulations! You&apos;ve unlocked FREE Delivery!
                </span>
              ) : (
                <span className="font-bold text-gray-800 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>
                    Add{' '}
                    <span className="text-orange-600 font-extrabold">
                      {totalQuantity === 1 ? '1 more item' : `Rs. ${shippingInfo.amountRemaining.toLocaleString()} more`}
                    </span>{' '}
                    to unlock <span className="text-emerald-700 font-extrabold">FREE Delivery!</span>
                  </span>
                </span>
              )}
              <span className="text-[11px] font-extrabold text-gray-600 shrink-0">
                {shippingInfo.progressPercent}%
              </span>
            </div>

            <div className="w-full h-2 bg-gray-200/80 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  shippingInfo.isFreeShipping
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                    : 'bg-gradient-to-r from-orange-500 to-amber-500'
                }`}
                style={{ width: `${shippingInfo.progressPercent}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-gray-500 mt-1.5">
              <span>
                {shippingInfo.isFreeShipping
                  ? 'Rs. 0 shipping applied on orders Rs. 5,000+'
                  : `Rs. ${shippingInfo.amountRemaining.toLocaleString()} away from Rs. 5,000 free shipping`}
              </span>
              <span className="font-semibold text-gray-600">
                {customerCity
                  ? `${customerCity}: ${deliveryCharges === 0 ? 'FREE' : `Rs. ${deliveryCharges}`}`
                  : 'ISB/RWP Rs. 180 • Others Rs. 280'}
              </span>
            </div>
          </div>
        )}

        {/* ---------------- VIEW 1: CART ITEMS ---------------- */}
        {view === 'cart' && (
          <>
            <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
              {cartItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-16">
                  <div className="w-16 h-16 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 mb-4">
                    <ShoppingBag className="w-8 h-8" />
                  </div>
                  <p className="text-base font-bold text-gray-800">Your bag is empty</p>
                  <p className="text-xs text-gray-500 mt-1 max-w-xs">
                    Browse our Bridal, Party Wear, Embroidery &amp; Casual dress collections.
                  </p>
                </div>
              ) : (
                cartItems.map((item, index) => (
                  <div
                    key={`${item.id || item._id || index}-${item.variant || ''}`}
                    className="flex gap-3 p-3 rounded-xl border border-gray-100 dark:border-white/10 bg-[#FAFAFA] dark:bg-[#2d0d19] hover:border-gray-200 dark:hover:border-[#e0a458]/40 transition-colors"
                  >
                    <div className="w-16 h-16 shrink-0 rounded-lg bg-white dark:bg-[#1a060d] flex items-center justify-center p-1.5 border border-gray-100 dark:border-white/10 overflow-hidden">
                      <img
                        src={item.productImg}
                        alt={item.title}
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#111827] dark:text-[#f5f0e8] truncate">
                        {item.title}
                      </p>
                      {item.variant && (
                        <span className="inline-block mt-0.5 mb-1 px-2 py-0.5 rounded-md bg-orange-500/15 text-orange-600 text-[10px] font-bold">
                          {item.variant}
                        </span>
                      )}
                      <p className="text-sm font-bold text-orange-600 mb-2">
                        Rs. {Number(item.price).toLocaleString()}
                      </p>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center border border-[#E5E7EB] bg-white rounded-lg">
                          <button
                            onClick={() => dispatch(updateQuantity({ id: item.id, variant: item.variant, amount: -1 }))}
                            className="px-2.5 py-1 text-gray-600 hover:text-black hover:bg-gray-100 rounded-l-lg transition-colors text-xs font-bold"
                          >
                            -
                          </button>
                          <span className="px-3 text-xs font-bold text-gray-800">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => dispatch(updateQuantity({ id: item.id, variant: item.variant, amount: 1 }))}
                            className="px-2.5 py-1 text-gray-600 hover:text-black hover:bg-gray-100 rounded-r-lg transition-colors text-xs font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => dispatch(removeFromCart({ id: item.id, variant: item.variant }))}
                      className="text-[#9CA3AF] hover:text-[#DC2626] p-1 self-start transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="border-t border-[#E5E7EB] p-5 bg-[#FAF9F6] space-y-3">
                {/* Badges */}
                <div className="flex items-center justify-between text-[11px] text-gray-600 pb-1">
                  <span className="flex items-center gap-1 text-emerald-700 font-medium">
                    <Truck className="w-3.5 h-3.5" /> Free Delivery on Rs. 5,000+
                  </span>
                  <span className="flex items-center gap-1 text-blue-700 font-medium">
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Support
                  </span>
                </div>

                <div className="space-y-1.5 text-xs border-b border-gray-200 pb-2.5">
                  <div className="flex items-center justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-gray-900">Rs. {Math.round(total).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600">
                    <span>
                      Delivery ({customerCity ? customerCity : 'ISB/RWP Rs. 180 • Other Rs. 280'})
                    </span>
                    {deliveryCharges === 0 ? (
                      <span className="font-extrabold text-emerald-700">FREE</span>
                    ) : (
                      <span className="font-semibold text-gray-900">Rs. {deliveryCharges}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#6B7280]">Estimated Total</span>
                  <span className="text-xl font-black text-[#111827]">
                    Rs. {Math.round(finalTotal).toLocaleString()}
                  </span>
                </div>

                {/* Primary Button */}
                <button
                  onClick={() => setView('checkout')}
                  className="w-full py-3.5 text-sm font-bold text-white bg-orange-600 hover:bg-orange-500 rounded-xl transition-all shadow-md shadow-orange-600/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  Proceed to Checkout
                </button>

                {/* Quick WhatsApp Checkout Button */}
                <button
                  onClick={handleOpenWhatsAppDirect}
                  className="w-full py-2.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  Quick Order via WhatsApp (0337-1527111)
                </button>
              </div>
            )}
          </>
        )}

        {/* ---------------- VIEW 2: CHECKOUT & PAYMENT SELECTION ---------------- */}
        {view === 'checkout' && (
          <div className="flex-1 flex flex-col justify-between overflow-y-auto">
            <div className="p-5 space-y-5">
              {/* Order total banner */}
              <div className="bg-orange-50/80 border border-orange-200 rounded-xl p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-xs text-orange-900 font-semibold block">Payable Total (incl. Delivery)</span>
                  <span className="text-lg font-black text-orange-700">
                    Rs. {Math.round(finalTotal).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-orange-800 block mt-0.5">
                    {deliveryCharges === 0
                      ? 'FREE Delivery Applied!'
                      : `Includes Rs. ${deliveryCharges} delivery (${customerCity || 'Standard'})`}
                  </span>
                </div>
                <span className="text-xs text-orange-800 bg-orange-100 px-2 py-1 rounded-md font-bold">
                  {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              {/* Error Message */}
              {errorMessage && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg leading-relaxed">
                  {errorMessage}
                </div>
              )}

              {/* 1. Payment Method Options */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5">
                  Select Payment Method
                </label>
                <div className="space-y-2.5">
                  {/* Option 1: Cash on Delivery */}
                  <label
                    onClick={() => setPaymentMethod('cod')}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                      paymentMethod === 'cod'
                        ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-500'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-1 text-orange-600 focus:ring-orange-500"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                          <Truck className="w-4 h-4 text-orange-600" /> Cash on Delivery (COD)
                        </span>
                        <span className="text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                          Pakistan
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Pay with cash when your parcel arrives at your doorstep.
                      </p>
                    </div>
                  </label>

                  {/* Option 2: Advance Payment (Bank IBAN / Easypaisa / JazzCash Slip Upload) */}
                  <label
                    onClick={() => setPaymentMethod('advance')}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                      paymentMethod === 'advance'
                        ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-500'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="advance"
                      checked={paymentMethod === 'advance'}
                      onChange={() => setPaymentMethod('advance')}
                      className="mt-1 text-orange-600 focus:ring-orange-500"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                          <CreditCard className="w-4 h-4 text-orange-600" /> Advance Payment / Slip Upload
                        </span>
                        <span className="text-[10px] font-extrabold uppercase bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full shrink-0">
                          Bank / Easypaisa
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Transfer via MCB Islamic IBAN, Easypaisa or JazzCash &amp; enter TID or upload receipt screenshot.
                      </p>
                    </div>
                  </label>

                  {/* Option 3: Order on WhatsApp */}
                  <label
                    onClick={() => setPaymentMethod('whatsapp')}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                      paymentMethod === 'whatsapp'
                        ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="whatsapp"
                      checked={paymentMethod === 'whatsapp'}
                      onChange={() => setPaymentMethod('whatsapp')}
                      className="mt-1 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                          <MessageCircle className="w-4 h-4 text-emerald-600" /> Order via WhatsApp
                        </span>
                        <span className="text-[10px] font-extrabold uppercase bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                          Instant
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Chat directly with ShaAhm team on WhatsApp to confirm order &amp; sizes.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Advance Payment Account Details, Transaction ID & Receipt Upload */}
              {paymentMethod === 'advance' && (
                <div className="p-3.5 rounded-xl border border-orange-200 bg-orange-50/50 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold uppercase tracking-wider text-orange-950 text-[11px]">
                      Transfer Details (Total: Rs. {Math.round(finalTotal).toLocaleString()})
                    </span>
                    <span className="text-[10px] font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full">
                      Step 1: Pay • Step 2: Attach Proof
                    </span>
                  </div>

                  {/* Bank & Easypaisa Account Cards */}
                  <div className="space-y-2 bg-white border border-orange-200/80 rounded-lg p-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                      <div>
                        <p className="font-bold text-gray-900">
                          {ADVANCE_BANK_ACCOUNTS.bankName} — {ADVANCE_BANK_ACCOUNTS.bankTitle}
                        </p>
                        <p className="font-mono text-[11px] text-gray-700 mt-0.5">
                          IBAN: {ADVANCE_BANK_ACCOUNTS.iban}
                        </p>
                        <p className="font-mono text-[11px] text-gray-500">
                          Acct #: {ADVANCE_BANK_ACCOUNTS.accountNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyValue('IBAN', ADVANCE_BANK_ACCOUNTS.iban)}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 hover:border-orange-400 text-[11px] font-bold text-gray-700 flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {copiedField === 'IBAN' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedField === 'IBAN' ? 'Copied' : 'Copy IBAN'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div>
                        <p className="font-bold text-gray-900">
                          Easypaisa — {ADVANCE_BANK_ACCOUNTS.easypaisaName}
                        </p>
                        <p className="font-mono text-[11px] text-emerald-700 font-bold mt-0.5">
                          {ADVANCE_BANK_ACCOUNTS.easypaisaNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyValue('Easypaisa Number', ADVANCE_BANK_ACCOUNTS.easypaisaNumber)}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 hover:border-emerald-400 text-[11px] font-bold text-gray-700 flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {copiedField === 'Easypaisa Number' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedField === 'Easypaisa Number' ? 'Copied' : 'Copy #'}
                      </button>
                    </div>
                  </div>

                  {/* Channel Selector (Only MCB Islamic or Easypaisa) */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Payment Channel Used
                    </label>
                    <select
                      value={advanceChannel}
                      onChange={(e) => setAdvanceChannel(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
                    >
                      <option value="MCB Islamic">MCB Islamic (IBAN / Account)</option>
                      <option value="Easypaisa">Easypaisa</option>
                    </select>
                  </div>

                  {/* Transaction ID / TID */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Transaction ID / TID (or upload screenshot below)
                    </label>
                    <input
                      type="text"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="Enter Transaction ID / TID / Reference #"
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  {/* Receipt Screenshot Upload */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Payment Receipt Screenshot
                    </label>
                    <label className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-lg border border-dashed border-orange-300 bg-white hover:bg-orange-50/40 cursor-pointer transition-colors text-center">
                      <Upload className="w-4 h-4 text-orange-600" />
                      <span className="text-[11px] font-semibold text-gray-700">
                        {receiptFileName ? receiptFileName : 'Tap to upload payment screenshot (JPG, PNG, WEBP)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleReceiptFileChange}
                        className="hidden"
                      />
                    </label>

                    {receiptDataUrl && (
                      <div className="mt-2 flex items-center justify-between gap-2 bg-white border border-gray-200 rounded-lg p-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={receiptDataUrl}
                            alt="Payment receipt preview"
                            className="w-11 h-11 rounded object-cover border border-gray-100 shrink-0"
                          />
                          <span className="text-[11px] font-medium text-gray-700 truncate">
                            {receiptFileName || 'Receipt uploaded'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setReceiptDataUrl('');
                            setReceiptFileName('');
                          }}
                          className="text-[11px] font-bold text-red-600 hover:underline shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 2. Number Choice for WhatsApp */}
              {paymentMethod === 'whatsapp' && (
                <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-950">WhatsApp Order Number:</span>
                  <span className="text-xs font-bold text-emerald-700">0337-1527111</span>
                </div>
              )}

              {/* Promotion Code Section */}
              <div className="p-3.5 rounded-xl border border-dashed border-orange-300 bg-orange-50/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-orange-500" />
                    Promotion Code
                  </label>
                  {appliedPromo && (
                    <span className="text-[11px] font-bold text-emerald-700">
                      -{appliedPromo.discountPercent}% OFF
                    </span>
                  )}
                </div>

                {appliedPromo ? (
                  <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-emerald-800">
                        {appliedPromo.code} ({appliedPromo.discountPercent}% OFF)
                      </p>
                      <p className="text-[11px] text-emerald-700 truncate">
                        {appliedPromo.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemovePromo}
                      className="text-[11px] font-bold text-red-600 hover:underline shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => {
                        setPromoInput(e.target.value.toUpperCase());
                        setPromoError('');
                      }}
                      placeholder="Enter promo code (e.g. EID20)"
                      className="flex-1 px-3 py-2 text-xs font-mono uppercase bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      disabled={isApplyingPromo || !promoInput.trim()}
                      className="px-3.5 py-2 rounded-lg bg-black hover:bg-orange-500 text-white text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                    >
                      {isApplyingPromo ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                )}

                {promoError && (
                  <p className="text-[11px] text-red-600 font-medium">{promoError}</p>
                )}

                <div className="pt-1 border-t border-orange-200/50 space-y-1 text-xs">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>Rs. {Math.round(total).toLocaleString()}</span>
                  </div>
                  {appliedPromo && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Promo ({appliedPromo.code})</span>
                      <span>-Rs. {discountAmount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-700">
                    <span>
                      Delivery Charges{' '}
                      <span className="text-[10px] text-gray-500">
                        ({customerCity ? customerCity : 'Select city below'})
                      </span>
                    </span>
                    {deliveryCharges === 0 ? (
                      <span className="font-extrabold text-emerald-700">FREE (Rs. 0)</span>
                    ) : (
                      <span className="font-bold text-gray-900">Rs. {deliveryCharges.toLocaleString()}</span>
                    )}
                  </div>
                  <div className="flex justify-between font-black text-gray-900 pt-0.5">
                    <span>Payable Total</span>
                    <span className="text-orange-600">Rs. {Math.round(finalTotal).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* 3. Delivery Details Form (Required for COD, optional for WhatsApp) */}
              {(paymentMethod === 'cod' || paymentMethod === 'whatsapp') && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Delivery Information
                    </label>
                    {paymentMethod === 'cod' && (
                      <span className="text-[10px] text-orange-600 font-bold">* Required for COD</span>
                    )}
                  </div>

                  {/* Name */}
                  <div>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        placeholder="Full Name *"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
                        required
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        placeholder="Email Address (e.g. you@example.com) *"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
                        required
                      />
                    </div>
                  </div>

                  {/* Phone */}
                  <div>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      <input
                        type="tel"
                        placeholder="Phone / WhatsApp Number (e.g. 0337-1527111) *"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
                        required
                      />
                    </div>
                  </div>

                  {/* City */}
                  <div className="space-y-1.5">
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        list="pakistan-cities-list"
                        placeholder="City (e.g. Islamabad, Rawalpindi, Lahore, Karachi) *"
                        value={customerCity}
                        onChange={(e) => setCustomerCity(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
                        required
                      />
                      <datalist id="pakistan-cities-list">
                        {POPULAR_PAKISTAN_CITIES.map((city) => (
                          <option key={city} value={city} />
                        ))}
                      </datalist>
                    </div>

                    {/* Quick City Rate Chips */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                      <div className="flex flex-wrap gap-1">
                        {['Islamabad', 'Rawalpindi', 'Lahore', 'Karachi'].map((quickCity) => (
                          <button
                            key={quickCity}
                            type="button"
                            onClick={() => setCustomerCity(quickCity)}
                            className={`px-2 py-0.5 rounded-md border font-semibold transition-colors cursor-pointer ${
                              customerCity.trim().toLowerCase() === quickCity.toLowerCase()
                                ? 'bg-orange-500 text-white border-orange-500'
                                : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-orange-300'
                            }`}
                          >
                            {quickCity}
                          </button>
                        ))}
                      </div>
                      <span className="font-bold text-gray-600">
                        {shippingInfo.isFreeShipping
                          ? 'FREE Delivery (Rs. 5,000+)'
                          : shippingInfo.twin
                            ? 'Twin Cities Rate: Rs. 180'
                            : 'Nationwide Rate: Rs. 280'}
                      </span>
                    </div>
                  </div>

                  {/* Address */}
                  <div>
                    <textarea
                      placeholder="Complete Street Address &amp; Nearest Landmark *"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      rows={2}
                      className="w-full p-2.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500 resize-none"
                      required
                    />
                  </div>

                  {/* Optional Notes */}
                  <div>
                    <input
                      type="text"
                      placeholder="Order Notes / Size specifics (Optional)"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Submit Button in Checkout view */}
            <div className="border-t border-[#E5E7EB] p-5 bg-[#FAF9F6]">
              {(paymentMethod === 'cod' || paymentMethod === 'advance') && (
                <button
                  onClick={handleCheckoutSubmit}
                  disabled={isProcessing}
                  className="w-full py-3.5 text-sm font-bold text-white bg-orange-600 hover:bg-orange-500 rounded-xl transition-all shadow-md shadow-orange-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Submitting Order...
                    </>
                  ) : paymentMethod === 'advance' ? (
                    `Submit Advance Payment Order (Rs. ${Math.round(finalTotal).toLocaleString()})`
                  ) : (
                    `Confirm Cash on Delivery Order (Rs. ${Math.round(finalTotal).toLocaleString()})`
                  )}
                </button>
              )}

              {paymentMethod === 'whatsapp' && (
                <button
                  onClick={handleCheckoutSubmit}
                  className="w-full py-3.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Order to WhatsApp (0337-1527111)
                </button>
              )}
            </div>
          </div>
        )}

        {/* ---------------- VIEW 3: ORDER SUCCESS ---------------- */}
        {view === 'success' && (
          <div className="flex-1 flex flex-col justify-between p-6 overflow-y-auto text-center">
            <div className="space-y-4 pt-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-xs">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <h3 className="text-xl font-black text-gray-900">Shukriya! Order Received</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Aapka order ShaAhm Collections mein register ho gaya hai.
                </p>
              </div>

              {completedOrder && (
                <div className="bg-[#FAF9F6] border border-gray-200 rounded-xl p-4 text-left text-xs space-y-2 mt-4">
                  <div className="flex justify-between border-b border-gray-200 pb-2">
                    <span className="text-gray-500">Order ID:</span>
                    <span className="font-mono font-bold text-gray-900">#{completedOrder.id.slice(0, 8)}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-200 pb-2">
                    <span className="text-gray-500">Delivery Charges:</span>
                    <span className="font-semibold text-gray-800">
                      {Number(completedOrder.deliveryCharges || 0) === 0
                        ? 'FREE (Rs. 0)'
                        : `Rs. ${Number(completedOrder.deliveryCharges).toLocaleString()}`}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-gray-200 pb-2">
                    <span className="text-gray-500">Total Amount:</span>
                    <span className="font-bold text-orange-600">Rs. {Math.round(completedOrder.total).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-200 pb-2">
                    <span className="text-gray-500">Payment:</span>
                    <span className="font-semibold text-gray-800">Cash on Delivery (Pending)</span>
                  </div>
                  <div className="pt-1">
                    <span className="text-gray-500 block text-[11px]">Delivery To:</span>
                    <p className="font-medium text-gray-800">{completedOrder.name} ({completedOrder.phone})</p>
                    {completedOrder.email && (
                      <p className="text-gray-600 text-[11px]">{completedOrder.email}</p>
                    )}
                    <p className="text-gray-600 text-[11px] mt-0.5">{completedOrder.address}</p>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-gray-500 max-w-xs mx-auto leading-relaxed">
                Hamari team WhatsApp par aapse delivery confirmation ke liye rabta karegi. Fast response ke liye aap khud bhi message bhej sakte hain:
              </p>

              {/* Direct WhatsApp Confirmation Button */}
              <a
                href={`https://wa.me/${PRIMARY_WHATSAPP}?text=${encodeURIComponent(
                  `Salam ShaAhm Collections!\nI have placed an order #${completedOrder?.id?.slice(0, 8) || ''}.\nName: ${completedOrder?.name || ''}\nTotal: Rs. ${completedOrder?.total || ''}\nPlease confirm my delivery schedule. Thank you!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                Confirm on WhatsApp (0337-1527111)
              </a>
            </div>

            <div className="pt-6 border-t border-gray-100">
              <button
                onClick={handleCloseModal}
                className="w-full py-3 text-xs font-bold text-gray-700 hover:text-black bg-gray-100 hover:bg-gray-200 rounded-xl transition-all"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};

export default CartDrawer;
