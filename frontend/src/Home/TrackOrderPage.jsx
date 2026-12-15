import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE } from '../utils/apiClient';
import Navbar from './NavBar';
import Footer from './Footer';
import {
  Search,
  Package,
  Truck,
  CheckCircle2,
  ShoppingBag,
  XCircle,
  Phone,
  MapPin,
  Loader2,
  AlertCircle,
  MessageCircle,
  Copy,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';

const WA_BASE = 'https://wa.me/923371527111';

const STEPS = [
  { key: 'PENDING', label: 'Order Placed', icon: ShoppingBag },
  { key: 'CONFIRMED', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'SHIPPED', label: 'Shipped', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: Package },
];

const getStepIdx = (order) => {
  const s = String(order?.status || '').toUpperCase();
  if (s === 'CANCELLED' || s === 'CANCELED') return -1;
  if (order?.deliveredAt || s === 'DELIVERED') return 3;
  if (s === 'SHIPPED' || s === 'OUT_FOR_DELIVERY') return 2;
  if (s === 'CONFIRMED' || s === 'PROCESSING') return 1;
  return 0;
};

const TrackOrderPage = () => {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [phone, setPhone] = useState(searchParams.get('phone') || '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [orderData, setOrderData] = useState(null);
  const [copiedTracking, setCopiedTracking] = useState(false);

  const performLookup = async (ordNum, phoneNum) => {
    const cleanOrd = String(ordNum || '').trim();
    const cleanPhone = String(phoneNum || '').trim();
    if (!cleanOrd || !cleanPhone) {
      setErrorMsg('Please enter both your Order Number (e.g. ORD-2026-000001) and Phone Number.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setOrderData(null);

    try {
      const res = await axios.get(`${API_BASE}/orders/track`, {
        params: { orderNumber: cleanOrd, phone: cleanPhone },
      });
      if (res.data?.success && res.data?.data) {
        setOrderData(res.data.data);
      } else {
        setErrorMsg(res.data?.message || 'Order not found.');
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          'No matching order found. Please check your Order Number and Phone Number.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Track Your Order | ShaAhm Collections';
    const initialOrd = searchParams.get('order');
    const initialPhone = searchParams.get('phone');
    let active = true;
    if (initialOrd && initialPhone) {
      Promise.resolve().then(() => {
        if (active) performLookup(initialOrd, initialPhone);
      });
    }
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    performLookup(orderNumber, phone);
  };

  const handleCopyTracking = (val) => {
    if (!val) return;
    navigator.clipboard?.writeText(val);
    setCopiedTracking(true);
    toast.success('Tracking number copied!');
    setTimeout(() => setCopiedTracking(false), 2000);
  };

  const stepIdx = orderData ? getStepIdx(orderData) : 0;
  const isCancelled = orderData && String(orderData.status || '').toUpperCase() === 'CANCELLED';
  const waHelpUrl = orderData
    ? `${WA_BASE}?text=${encodeURIComponent(
        `Salam ShaAhm Collections, I need an update on my order ${orderData.orderNumber}.`
      )}`
    : WA_BASE;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-gray-900 font-sans antialiased flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        <div className="bg-white rounded-3xl border border-gray-200/80 p-6 sm:p-8 shadow-xs">
          <div className="max-w-xl">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-orange-600">
              Live Order &amp; Courier Status
            </span>
            <h1
              className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Track Your Order
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1.5">
              Enter your Order Number (such as <span className="font-mono font-bold text-gray-800">ORD-2026-000001</span>) and the Phone Number used at checkout — no login required.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <Package className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Order Number (ORD-2026-...)"
                className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white text-xs sm:text-sm font-medium focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="sm:col-span-4 relative">
              <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone (e.g. 0300-1234567)"
                className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white text-xs sm:text-sm font-medium focus:outline-none focus:border-orange-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="sm:col-span-3 py-3 px-5 rounded-xl bg-black hover:bg-orange-600 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Track Order
            </button>
          </form>

          {errorMsg && (
            <div className="mt-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {orderData && (
          <div className="bg-white rounded-3xl border border-gray-200/80 p-6 sm:p-8 shadow-xs space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg sm:text-xl font-black text-gray-900 font-mono">
                    {orderData.orderNumber}
                  </h2>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${
                      isCancelled
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : stepIdx === 3
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-orange-50 text-orange-700 border-orange-200'
                    }`}
                  >
                    {orderData.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Placed on{' '}
                  {new Date(orderData.createdAt).toLocaleString('en-PK', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}{' '}
                  • Payment: <strong className="text-gray-700">{orderData.paymentMethod}</strong> ({orderData.paymentStatus})
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-[11px] text-gray-400 uppercase font-bold block">Total Payable</span>
                <span className="text-xl font-black text-gray-900">
                  Rs. {Math.round(orderData.totalAmount || 0).toLocaleString()}
                </span>
              </div>
            </div>

            {isCancelled ? (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-extrabold text-red-800 uppercase tracking-wider">
                    Order Cancelled
                  </p>
                  {orderData.cancelReason && (
                    <p className="text-xs text-red-700 mt-0.5">Reason: {orderData.cancelReason}</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {STEPS.map((st, idx) => {
                  const Icon = st.icon;
                  const completed = idx <= stepIdx;
                  const active = idx === stepIdx;
                  return (
                    <div
                      key={st.key}
                      className={`p-4 rounded-2xl border transition-all ${
                        active
                          ? 'bg-orange-50/80 border-orange-400 shadow-xs'
                          : completed
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : 'bg-gray-50/70 border-gray-200/70 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                            completed
                              ? 'bg-orange-600 text-white'
                              : 'bg-gray-200 text-gray-500'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="text-[10px] font-extrabold text-gray-400">0{idx + 1}</span>
                      </div>
                      <p className="text-xs font-bold text-gray-900">{st.label}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {completed ? 'Completed' : 'Upcoming'}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-gray-200/80 space-y-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-orange-600" /> Courier &amp; Tracking
                </span>
                {orderData.courierName || orderData.trackingNumber ? (
                  <>
                    <p className="text-xs font-bold text-gray-900">
                      Courier: {orderData.courierName || 'Assigned Courier'}
                    </p>
                    {orderData.trackingNumber && (
                      <div className="flex items-center gap-2 pt-0.5">
                        <span className="font-mono text-xs font-extrabold text-orange-700 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200">
                          {orderData.trackingNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyTracking(orderData.trackingNumber)}
                          className="p-1.5 rounded-lg bg-white border border-gray-200 hover:border-orange-400 text-gray-600 cursor-pointer"
                          title="Copy Tracking ID"
                        >
                          {copiedTracking ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-gray-500">
                    Courier tracking ID will appear once your parcel is handed over for shipping.
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-gray-200/80 space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-orange-600" /> Delivery Destination
                </span>
                <p className="text-xs font-bold text-gray-900">
                  {orderData.shippingAddress?.fullName}
                </p>
                <p className="text-xs text-gray-600">
                  {[orderData.shippingAddress?.city, orderData.shippingAddress?.province]
                    .filter(Boolean)
                    .join(', ') || 'Pakistan'}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                Items in This Order ({orderData.items?.length || 0})
              </h3>
              <div className="divide-y divide-gray-100 border border-gray-200/70 rounded-2xl overflow-hidden">
                {(orderData.items || []).map((item) => (
                  <div key={item.id} className="p-3.5 bg-white flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.productImg && (
                        <img
                          src={item.productImg}
                          alt={item.title}
                          className="w-12 h-12 rounded-xl object-cover border border-gray-100 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {item.variant ? `${item.variant} • ` : ''}Qty: {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm font-black text-gray-900 shrink-0">
                      Rs. {Math.round(Number(item.price) * Number(item.quantity)).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-gray-100 text-xs text-gray-500">
              <span>Need help with your delivery or timing?</span>
              <a
                href={waHelpUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-bold text-emerald-700 hover:text-emerald-800"
              >
                <MessageCircle className="w-4 h-4" /> Chat on WhatsApp (0337-1527111)
              </a>
            </div>
          </div>
        )}

        <div className="text-center text-xs text-gray-400">
          Have an account?{' '}
          <Link to="/profile?tab=orders" className="text-orange-600 font-bold hover:underline">
            View full order history &amp; invoices in Profile
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default TrackOrderPage;
