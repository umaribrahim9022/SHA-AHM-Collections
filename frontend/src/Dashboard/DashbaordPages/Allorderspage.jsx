import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Loader2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Trash2,
  Printer,
  Download,
  Truck,
  Eye,
  X,
  Phone,
  MapPin,
  Package,
  MessageCircle,
  Clock,
  CreditCard,
} from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE } from '../../utils/apiClient';
import { printOrderInvoice } from '../../utils/invoiceGenerator';

const statusStyles = {
  DELIVERED: 'bg-[#F0FDF4] text-[#16A34A] border-emerald-200',
  SHIPPED: 'bg-blue-50 text-blue-700 border-blue-200',
  CONFIRMED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  CANCELLED: 'bg-red-50 text-red-600 border-red-200',
  PENDING: 'bg-[#FFFBEB] text-[#D97706] border-amber-200',
};

const PaidStyles = {
  PAID: 'bg-[#F0FDF4] text-[#16A34A]',
  REFUNDED: 'bg-purple-50 text-purple-700',
  UNPAID: 'bg-[#FFFBEB] text-[#D97706]',
};

const COURIERS = ['TCS', 'Leopards Courier', 'M&P', 'Trax', 'PostEx', 'Pakistan Post', 'Rider / Self Delivery'];

const formatWhatsAppNumber = (phone = '') => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  return `92${digits}`;
};

const AllOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination & modal state
  const [page, setPage] = useState(1);
  const limit = 10;
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState(null);

  // Order Detail Modal + Ship/Cancel prompt state
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [transitionModal, setTransitionModal] = useState(null); // { order, nextStatus }
  const [courierName, setCourierName] = useState('TCS');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [adminOverride, setAdminOverride] = useState(false);

  useEffect(() => {
    const fetchOrders = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await axios.get(`${API_BASE}/orders-all`, {
          params: { page, limit },
          withCredentials: true,
        });

        if (res.data.success) {
          const { orders, pagination } = res.data.data;
          setOrders(orders || []);
          setTotalPages(pagination?.totalPages || 1);
          setTotalOrders(pagination?.total || 0);
        } else {
          setError(res.data.message);
        }
      } catch (err) {
        console.error('Error fetching orders:', err);
        setError('Failed to load orders.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrders();
  }, [page, limit]);

  const handleNext = () => {
    if (page < totalPages) setPage((prev) => prev + 1);
  };

  const handlePrevious = () => {
    if (page > 1) setPage((prev) => prev - 1);
  };

  const handleDeleteOrder = async (orderId) => {
    const previousOrders = orders;
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    setTotalOrders((prev) => Math.max(0, prev - 1));
    if (selectedOrder?.id === orderId) setSelectedOrder(null);

    try {
      const res = await axios.delete(`${API_BASE}/orders/${orderId}`, { withCredentials: true });
      toast.success(res.data?.message || 'Order deleted successfully.');
    } catch (err) {
      setOrders(previousOrders);
      setTotalOrders((prev) => prev + 1);
      toast.error(err.response?.data?.message || 'Failed to delete order.');
    }
  };

  const handleDownloadAdminInvoicePdf = async (order) => {
    setDownloadingPdfId(order.id);
    try {
      const res = await axios.get(`${API_BASE}/admin/orders/${order.id}/invoice`, {
        responseType: 'blob',
        withCredentials: true,
      });
      const invCode = order.orderNumber
        ? order.orderNumber.replace(/^ORD-/, 'INV-')
        : `INV-${String(order.id).slice(-8).toUpperCase()}`;
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `${invCode}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      toast.success(`Downloaded ${invCode}.pdf`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to download PDF invoice.');
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const executeOrderTransition = async (orderId, payload) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await axios.patch(`${API_BASE}/admin/orders/${orderId}/status`, payload, {
        withCredentials: true,
      });
      if (res.data?.success) {
        toast.success(res.data.message || `Order updated to ${payload.status}!`);
        const updated = res.data.data;
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  ...updated,
                  status: updated?.status || payload.status,
                }
              : o
          )
        );
        if (selectedOrder?.id === orderId) {
          setSelectedOrder((prev) => (prev ? { ...prev, ...updated, status: updated?.status || payload.status } : null));
        }
        setTransitionModal(null);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const initiateStatusAction = (order, nextStatus) => {
    if (nextStatus === 'SHIPPED') {
      setCourierName(order.courierName || 'TCS');
      setTrackingNumber(order.trackingNumber || '');
      setTransitionModal({ order, nextStatus: 'SHIPPED' });
      return;
    }
    if (nextStatus === 'CANCELLED') {
      setCancelReason('');
      setAdminOverride(String(order.status || '').toUpperCase() === 'SHIPPED');
      setTransitionModal({ order, nextStatus: 'CANCELLED' });
      return;
    }
    executeOrderTransition(order.id, { status: nextStatus });
  };

  const handleTransitionFormSubmit = (e) => {
    e.preventDefault();
    if (!transitionModal) return;
    const { order, nextStatus } = transitionModal;

    if (nextStatus === 'SHIPPED') {
      if (!courierName.trim() || !trackingNumber.trim()) {
        toast.error('Please enter both courier name and tracking number.');
        return;
      }
      executeOrderTransition(order.id, {
        status: 'SHIPPED',
        courierName: courierName.trim(),
        trackingNumber: trackingNumber.trim(),
      });
      return;
    }

    if (nextStatus === 'CANCELLED') {
      if (!cancelReason.trim()) {
        toast.error('Please enter a cancellation reason.');
        return;
      }
      executeOrderTransition(order.id, {
        status: 'CANCELLED',
        cancelReason: cancelReason.trim(),
        adminOverride,
      });
    }
  };

  const getOrderWhatsAppUrl = (order) => {
    const rawPhone = order.shippingAddress?.phone || order.customer?.phone || '';
    const waPhone = formatWhatsAppNumber(rawPhone);
    if (!waPhone) return null;
    const code = order.orderNumber || `ORD-${String(order.id).slice(-8).toUpperCase()}`;
    const st = String(order.status || 'PENDING').toUpperCase();
    const trackingLine =
      st === 'SHIPPED' && order.trackingNumber
        ? ` Your parcel has been dispatched via ${order.courierName || 'courier'} (Tracking #: ${order.trackingNumber}).`
        : '';
    const msg = encodeURIComponent(
      `Assalam-o-Alaikum ${order.shippingAddress?.fullName || order.customer?.name || 'Customer'}! Update from ShaAhm Collections regarding your order ${code} (Status: ${st}).${trackingLine}`
    );
    return `https://wa.me/${waPhone}?text=${msg}`;
  };

  return (
    <>
      {error && <div className="mb-4 text-red-500 text-sm">{error}</div>}

      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-x-auto shadow-xs">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E5E7EB] text-left text-[#6B7280] bg-gray-50/60">
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Payment</th>
              <th className="px-4 py-3 font-semibold">Total</th>
              <th className="px-4 py-3 font-semibold">Status & Tracking</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="6" className="px-5 py-8 text-center text-[#9CA3AF]">
                  <Loader2 className="w-5 h-5 animate-spin inline-block mr-2" />
                  Loading orders…
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-5 py-8 text-center text-[#9CA3AF]">
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const status = (order.status || (order.isDelivered ? 'DELIVERED' : 'PENDING')).toUpperCase();
                const payStatus = (order.paymentStatus || (order.isPaid ? 'PAID' : 'UNPAID')).toUpperCase();
                const isBusy = updatingOrderId === order.id;
                const orderCode = order.orderNumber || `#${order.id.slice(-8).toUpperCase()}`;
                const waUrl = getOrderWhatsAppUrl(order);

                return (
                  <tr
                    key={order.id}
                    className="border-b border-[#E5E7EB] last:border-0 hover:bg-gray-50/70 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="font-bold text-[#111827] hover:text-orange-600 transition-colors text-left cursor-pointer"
                      >
                        {orderCode}
                      </button>
                      <p className="text-[11px] text-gray-400">
                        {new Date(order.createdAt).toLocaleDateString('en-PK', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-[#111827]">
                        {order.shippingAddress?.fullName || order.customer?.name || 'Unknown'}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {order.shippingAddress?.phone || order.customer?.phone || order.customer?.email || ''}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          PaidStyles[payStatus] || PaidStyles.UNPAID
                        }`}
                      >
                        {payStatus}
                      </span>
                      <p className="text-[10px] text-gray-400 mt-0.5 font-medium">
                        {order.paymentMethod || 'COD'}
                      </p>
                    </td>

                    <td className="px-4 py-3 font-semibold text-[#111827]">
                      Rs. {Number(order.totalAmount || 0).toLocaleString()}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          statusStyles[status] || statusStyles.PENDING
                        }`}
                      >
                        {status}
                      </span>
                      {order.trackingNumber && (
                        <p className="text-[11px] text-blue-600 font-mono mt-1">
                          {order.courierName}: {order.trackingNumber}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {/* View Details */}
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          title="View Full Order Details"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>

                        {/* Lifecycle Primary Next Action */}
                        {status === 'PENDING' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => initiateStatusAction(order, 'CONFIRMED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Confirm
                          </button>
                        )}

                        {status === 'CONFIRMED' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => initiateStatusAction(order, 'SHIPPED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            Mark Shipped
                          </button>
                        )}

                        {status === 'SHIPPED' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => initiateStatusAction(order, 'DELIVERED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            <Package className="w-3.5 h-3.5" />
                            Mark Delivered
                          </button>
                        )}

                        {/* WhatsApp Customer */}
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Message Customer on WhatsApp"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>
                        )}

                        {/* PDF Invoice Download */}
                        <button
                          type="button"
                          disabled={downloadingPdfId === order.id}
                          onClick={() => handleDownloadAdminInvoicePdf(order)}
                          title="Download PDF Invoice"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer"
                        >
                          {downloadingPdfId === order.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          PDF
                        </button>

                        {/* Cancel Order (Allowed for PENDING, CONFIRMED, and SHIPPED with override) */}
                        {(status === 'PENDING' || status === 'CONFIRMED' || status === 'SHIPPED') && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => initiateStatusAction(order, 'CANCELLED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteOrder(order.id)}
                          title="Delete Order"
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* PAGINATION CONTROLS */}
        <div className="px-5 py-3 border-t border-[#E5E7EB] flex items-center justify-between text-xs text-[#6B7280]">
          <div>
            Showing{' '}
            <span className="font-medium text-[#111827]">
              {orders.length > 0 ? (page - 1) * limit + 1 : 0}
            </span>{' '}
            to <span className="font-medium text-[#111827]">{Math.min(page * limit, totalOrders)}</span> of{' '}
            <span className="font-medium text-[#111827]">{totalOrders}</span> orders
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevious}
              disabled={page === 1 || isLoading}
              className="p-1.5 border border-[#E5E7EB] rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-medium text-[#111827]">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={handleNext}
              disabled={page >= totalPages || isLoading}
              className="p-1.5 border border-[#E5E7EB] rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* SHIPPED / CANCELLED TRANSITION MODAL */}
      {transitionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-gray-200 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-gray-900">
                  {transitionModal.nextStatus === 'SHIPPED'
                    ? `Mark ${transitionModal.order.orderNumber || 'Order'} as Shipped`
                    : `Cancel ${transitionModal.order.orderNumber || 'Order'}`}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {transitionModal.nextStatus === 'SHIPPED'
                    ? 'Enter courier details so the customer can track their parcel.'
                    : 'Provide a clear reason. Product stock will be restored automatically.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTransitionModal(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTransitionFormSubmit} className="space-y-4">
              {transitionModal.nextStatus === 'SHIPPED' ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Courier Service
                    </label>
                    <select
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-semibold text-gray-900 focus:outline-none focus:border-blue-500"
                    >
                      {COURIERS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Tracking Number / Consignment #
                    </label>
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="e.g. 7789123456"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-mono text-gray-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Cancellation Reason
                    </label>
                    <textarea
                      rows={3}
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="e.g. Out of stock, customer requested cancellation on call..."
                      maxLength={250}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs text-gray-900 focus:outline-none focus:border-red-500"
                    />
                  </div>
                  {String(transitionModal.order.status || '').toUpperCase() === 'SHIPPED' && (
                    <label className="flex items-center gap-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminOverride}
                        onChange={(e) => setAdminOverride(e.target.checked)}
                        required
                      />
                      Confirm Admin Override to cancel an already shipped order
                    </label>
                  )}
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTransitionModal(null)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={updatingOrderId === transitionModal.order.id}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold disabled:opacity-50 cursor-pointer ${
                    transitionModal.nextStatus === 'SHIPPED'
                      ? 'bg-blue-600 hover:bg-blue-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {updatingOrderId === transitionModal.order.id && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  {transitionModal.nextStatus === 'SHIPPED' ? 'Confirm Shipment' : 'Confirm Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN ORDER DETAIL MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-gray-200 p-6 shadow-2xl space-y-5">
            {/* Modal Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-gray-200">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-lg font-extrabold text-gray-900">
                    {selectedOrder.orderNumber || `ORD-${selectedOrder.id.slice(-8).toUpperCase()}`}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                      statusStyles[String(selectedOrder.status || 'PENDING').toUpperCase()] || statusStyles.PENDING
                    }`}
                  >
                    {String(selectedOrder.status || 'PENDING').toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Placed on{' '}
                  {new Date(selectedOrder.createdAt).toLocaleString('en-PK', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={downloadingPdfId === selectedOrder.id}
                  onClick={() => handleDownloadAdminInvoicePdf(selectedOrder)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  PDF Invoice
                </button>
                <button
                  type="button"
                  onClick={() => printOrderInvoice(selectedOrder)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-100 text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Customer & Shipping Snapshot */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-gray-50 border border-gray-200/80 p-4 space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
                  Customer & Shipping Address
                </p>
                <p className="text-sm font-bold text-gray-900">
                  {selectedOrder.shippingAddress?.fullName || selectedOrder.customer?.name || 'Customer'}
                </p>
                {(selectedOrder.shippingAddress?.phone || selectedOrder.customer?.phone) && (
                  <p className="text-xs text-gray-600 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    {selectedOrder.shippingAddress?.phone || selectedOrder.customer?.phone}
                  </p>
                )}
                <p className="text-xs text-gray-600 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                  <span>
                    {selectedOrder.shippingAddress?.addressLine || selectedOrder.customer?.address || 'No street address'}
                    {(selectedOrder.shippingAddress?.city || selectedOrder.customer?.city)
                      ? `, ${selectedOrder.shippingAddress?.city || selectedOrder.customer?.city}`
                      : ''}
                  </span>
                </p>
                {getOrderWhatsAppUrl(selectedOrder) && (
                  <div className="pt-1.5">
                    <a
                      href={getOrderWhatsAppUrl(selectedOrder)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Chat on WhatsApp
                    </a>
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-gray-50 border border-gray-200/80 p-4 space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
                  Payment & Courier Info
                </p>
                <p className="text-xs text-gray-700 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-gray-400" />
                  Method: <strong>{selectedOrder.paymentMethod || 'COD'}</strong> •{' '}
                  <strong>{selectedOrder.paymentStatus || (selectedOrder.isPaid ? 'PAID' : 'UNPAID')}</strong>
                </p>
                {selectedOrder.courierName && (
                  <p className="text-xs text-blue-700">
                    Courier: <strong>{selectedOrder.courierName}</strong>
                  </p>
                )}
                {selectedOrder.trackingNumber && (
                  <p className="text-xs text-blue-700 font-mono">
                    Tracking #: <strong>{selectedOrder.trackingNumber}</strong>
                  </p>
                )}
                {selectedOrder.cancelReason && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2 mt-1">
                    <strong>Cancelled ({selectedOrder.cancelledBy || 'N/A'}):</strong>{' '}
                    {selectedOrder.cancelReason}
                  </p>
                )}
              </div>
            </div>

            {/* Quick Status Action Bar inside Modal */}
            <div className="flex flex-wrap items-center gap-2 bg-gray-50 border border-gray-200/80 rounded-xl p-3">
              <span className="text-xs font-bold text-gray-600 mr-auto">Update Order Status:</span>
              {String(selectedOrder.status || '').toUpperCase() === 'PENDING' && (
                <button
                  type="button"
                  disabled={updatingOrderId === selectedOrder.id}
                  onClick={() => initiateStatusAction(selectedOrder, 'CONFIRMED')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Confirm Order
                </button>
              )}
              {String(selectedOrder.status || '').toUpperCase() === 'CONFIRMED' && (
                <button
                  type="button"
                  disabled={updatingOrderId === selectedOrder.id}
                  onClick={() => initiateStatusAction(selectedOrder, 'SHIPPED')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5" />
                  Mark as Shipped
                </button>
              )}
              {String(selectedOrder.status || '').toUpperCase() === 'SHIPPED' && (
                <button
                  type="button"
                  disabled={updatingOrderId === selectedOrder.id}
                  onClick={() => initiateStatusAction(selectedOrder, 'DELIVERED')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Package className="w-3.5 h-3.5" />
                  Mark as Delivered
                </button>
              )}
              {['PENDING', 'CONFIRMED', 'SHIPPED'].includes(String(selectedOrder.status || '').toUpperCase()) && (
                <button
                  type="button"
                  disabled={updatingOrderId === selectedOrder.id}
                  onClick={() => initiateStatusAction(selectedOrder, 'CANCELLED')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel Order
                </button>
              )}
            </div>

            {/* Line Items */}
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-2.5">
                Ordered Items ({selectedOrder.orderItems?.length || 0})
              </h4>
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                {(selectedOrder.orderItems || []).map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 p-3 bg-white">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.product?.productImg || '/logo.jpg'}
                        alt={item.product?.title || item.product?.name || 'Product'}
                        className="w-11 h-11 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">
                          {item.product?.title || item.product?.name || 'Product'}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {item.variant ? `Variant: ${item.variant} • ` : ''}
                          Qty: {item.quantity} × Rs. {Number(item.price).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-gray-900 shrink-0">
                      Rs. {(Number(item.price) * Number(item.quantity)).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>Rs. {Number(selectedOrder.subtotal || selectedOrder.totalAmount || 0).toLocaleString()}</span>
              </div>
              {Number(selectedOrder.discountAmount || 0) > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Discount {selectedOrder.promoCode ? `(${selectedOrder.promoCode})` : ''}</span>
                  <span>- Rs. {Number(selectedOrder.discountAmount).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Delivery Charges</span>
                <span>Rs. {Number(selectedOrder.deliveryCharges || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-gray-900 pt-2 border-t border-gray-200">
                <span>Grand Total</span>
                <span>Rs. {Number(selectedOrder.totalAmount || 0).toLocaleString()}</span>
              </div>
            </div>

            {/* Audit Status History Timeline */}
            {Array.isArray(selectedOrder.statusHistory) && selectedOrder.statusHistory.length > 0 && (
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-2">
                  Status Audit History
                </h4>
                <div className="space-y-2 border-l-2 border-orange-400 pl-3.5 ml-1">
                  {selectedOrder.statusHistory.map((entry, index) => (
                    <div key={index} className="text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">{entry.status}</span>
                        <span className="text-[11px] text-gray-400">
                          {new Date(entry.changedAt).toLocaleString('en-PK', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      {entry.note && <p className="text-[11px] text-gray-500">{entry.note}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default AllOrdersPage;
