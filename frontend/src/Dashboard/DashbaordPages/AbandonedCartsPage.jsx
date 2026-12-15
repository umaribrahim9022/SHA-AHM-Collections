import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { API_BASE } from '../../utils/apiClient';
import { toast } from 'sonner';
import {
  ShoppingBag,
  MessageCircle,
  Mail,
  RefreshCw,
  Loader2,
  Clock,
  CheckCircle2,
  Phone,
  MapPin,
  Search,
  Send,
} from 'lucide-react';

const BACKEND_URL = API_BASE;

const normalizePakistanPhoneForWa = (rawPhone = '') => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith('3')) return `92${digits}`;
  return digits;
};

const formatIdleTime = (minutesIdle = 0) => {
  if (minutesIdle < 60) return `${minutesIdle}m ago`;
  const hours = Math.floor(minutesIdle / 60);
  const mins = minutesIdle % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m ago` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h ago`;
};

const AbandonedCartsPage = () => {
  const [carts, setCarts] = useState([]);
  const [thresholdHours, setThresholdHours] = useState(2);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sendingEmailId, setSendingEmailId] = useState(null);

  const fetchAbandonedCarts = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await axios.get(`${BACKEND_URL}/admin/abandoned-carts`, {
        withCredentials: true,
      });
      if (res.data?.success) {
        setCarts(res.data.data || []);
        if (res.data.thresholdHours) setThresholdHours(res.data.thresholdHours);
      }
    } catch {
      if (!silent) toast.error('Failed to load abandoned carts.');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    axios
      .get(`${BACKEND_URL}/admin/abandoned-carts`, { withCredentials: true })
      .then((res) => {
        if (!active) return;
        if (res.data?.success) {
          setCarts(res.data.data || []);
          if (res.data.thresholdHours) setThresholdHours(res.data.thresholdHours);
        }
      })
      .catch(() => {
        if (active) toast.error('Failed to load abandoned carts.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSendEmailReminder = async (cart) => {
    setSendingEmailId(cart.id);
    try {
      const res = await axios.post(
        `${BACKEND_URL}/admin/abandoned-carts/${cart.id}/send-email`,
        {},
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast.success(res.data.message || 'Recovery email sent!');
        setCarts((prev) =>
          prev.map((c) =>
            c.id === cart.id
              ? { ...c, reminderSent: true, reminderSentAt: new Date().toISOString() }
              : c
          )
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send recovery email.');
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleWhatsAppFollowUp = async (cart) => {
    const waPhone = normalizePakistanPhoneForWa(cart.customer?.phone);
    if (!waPhone) {
      toast.error('This customer has not saved a WhatsApp / phone number yet.');
      return;
    }

    const items = Array.isArray(cart.items) ? cart.items : [];
    const itemsList = items
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.title}${item.variant ? ` [${item.variant}]` : ''} x${item.quantity} (Rs. ${(
            Number(item.price) * Number(item.quantity)
          ).toLocaleString()})`
      )
      .join('\n');

    const msg = `Assalam-o-Alaikum ${cart.customer?.name || 'Customer'}! ✨\n\nAap ne *ShaAhm Collections* par apni shopping bag mein kuch khoobsurat dresses select kiye thay:\n\n${itemsList}\n\n*Total Bag Value:* Rs. ${Math.round(
      cart.subtotal || 0
    ).toLocaleString()}\n\nKya aap ko size ya Cash on Delivery (COD) order confirm karne mein koi madad chahiye? Hum aap ka parcel aaj hi dispatch kar sakte hain!`;

    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');

    try {
      await axios.patch(
        `${BACKEND_URL}/admin/abandoned-carts/${cart.id}/whatsapp-followed`,
        {},
        { withCredentials: true }
      );
      setCarts((prev) =>
        prev.map((c) => (c.id === cart.id ? { ...c, whatsappFollowUp: true } : c))
      );
    } catch {
      // Non-blocking UI status sync
    }
  };

  const filteredCarts = carts.filter((cart) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const itemsText = Array.isArray(cart.items)
      ? cart.items.map((i) => i.title || '').join(' ').toLowerCase()
      : '';
    return (
      (cart.customer?.name || '').toLowerCase().includes(q) ||
      (cart.customer?.email || '').toLowerCase().includes(q) ||
      (cart.customer?.phone || '').toLowerCase().includes(q) ||
      itemsText.includes(q)
    );
  });

  const totalRecoverableValue = carts.reduce((sum, c) => sum + (Number(c.subtotal) || 0), 0);
  const abandonedReadyCount = carts.filter((c) => c.isAbandonedEligible).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-[#E5E7EB]">
        <div>
          <h1 className="text-lg font-black text-gray-900 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-orange-600" />
            Abandoned Cart Recovery
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Logged-in customers who added items to their bag without checking out receive an automatic reminder email after{' '}
            <span className="font-bold text-gray-700">{thresholdHours} hours</span>, or you can follow up instantly on WhatsApp.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchAbandonedCarts()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-900 hover:bg-orange-600 text-white text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh List
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#E5E7EB]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Active Unchecked Bags
          </span>
          <p className="text-2xl font-black text-gray-900 mt-1">{carts.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#E5E7EB]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Abandoned ({thresholdHours}h+ Idle)
          </span>
          <p className="text-2xl font-black text-orange-600 mt-1">{abandonedReadyCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#E5E7EB]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Recoverable Revenue
          </span>
          <p className="text-2xl font-black text-emerald-700 mt-1">
            Rs. {Math.round(totalRecoverableValue).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Search & Table */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer, phone, email, or dress..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
            />
          </div>
          <span className="text-[11px] text-gray-500 font-medium">
            Showing {filteredCarts.length} saved bag{filteredCarts.length === 1 ? '' : 's'}
          </span>
        </div>

        {isLoading ? (
          <div className="p-12 flex justify-center text-gray-400">
            <Loader2 className="w-7 h-7 animate-spin" />
          </div>
        ) : filteredCarts.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500">
            No abandoned carts found right now.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E5E7EB] text-[#6B7280] uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Saved Bag Items</th>
                  <th className="px-5 py-3.5">Cart Value</th>
                  <th className="px-5 py-3.5">Idle &amp; Reminder Status</th>
                  <th className="px-5 py-3.5 text-right">1-Click Recovery</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredCarts.map((cart) => {
                  const items = Array.isArray(cart.items) ? cart.items : [];
                  const hasPhone = Boolean(normalizePakistanPhoneForWa(cart.customer?.phone));

                  return (
                    <tr key={cart.id} className="hover:bg-[#FAFAFA] transition-colors align-top">
                      {/* Customer Info */}
                      <td className="px-5 py-4 space-y-1">
                        <p className="font-bold text-gray-900">{cart.customer?.name || 'Customer'}</p>
                        <p className="text-[11px] text-gray-600 flex items-center gap-1">
                          <Mail className="w-3 h-3 text-gray-400" />
                          {cart.customer?.email}
                        </p>
                        {cart.customer?.phone && (
                          <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {cart.customer.phone}
                          </p>
                        )}
                        {cart.customer?.city && (
                          <p className="text-[11px] text-gray-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            {cart.customer.city}
                          </p>
                        )}
                      </td>

                      {/* Cart Items */}
                      <td className="px-5 py-4 space-y-2 max-w-xs">
                        {items.map((item, idx) => (
                          <div key={`${item.productId}-${idx}`} className="flex items-center gap-2.5">
                            {item.productImg && (
                              <img
                                src={item.productImg}
                                alt={item.title}
                                className="w-9 h-9 rounded-md object-contain bg-gray-50 border border-gray-200 p-0.5 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-gray-900 truncate">{item.title}</p>
                              <p className="text-[11px] text-gray-500">
                                {item.variant ? `${item.variant} • ` : ''}
                                Qty: {item.quantity} × Rs. {Number(item.price).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </td>

                      {/* Subtotal */}
                      <td className="px-5 py-4">
                        <span className="text-sm font-black text-gray-900">
                          Rs. {Math.round(cart.subtotal || 0).toLocaleString()}
                        </span>
                        <span className="block text-[11px] text-gray-500 mt-0.5">
                          {cart.itemCount} {cart.itemCount === 1 ? 'piece' : 'pieces'}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4 space-y-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            cart.isAbandonedEligible
                              ? 'bg-orange-100 text-orange-800 border border-orange-200'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {formatIdleTime(cart.minutesIdle)}
                        </span>

                        <div>
                          {cart.reminderSent ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Auto/Manual Email Sent
                            </span>
                          ) : (
                            <span className="text-[11px] text-gray-500 block">
                              Auto-email scheduled at {thresholdHours}h mark
                            </span>
                          )}
                        </div>

                        {cart.whatsappFollowUp && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">
                            <CheckCircle2 className="w-3.5 h-3.5" /> WhatsApp Followed Up
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex flex-col items-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleWhatsAppFollowUp(cart)}
                            disabled={!hasPhone}
                            title={
                              hasPhone
                                ? 'Open WhatsApp with pre-filled cart recovery message'
                                : 'No phone number saved on customer profile'
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-200 disabled:text-gray-400 text-white text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            1-Click WhatsApp
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendEmailReminder(cart)}
                            disabled={sendingEmailId === cart.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-800 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {sendingEmailId === cart.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Send className="w-3.5 h-3.5" />
                            )}
                            {cart.reminderSent ? 'Resend Email' : 'Send Email Now'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AbandonedCartsPage;
