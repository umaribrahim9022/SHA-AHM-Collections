import React, { useEffect, useState } from 'react';
import { Package, ShoppingCart, Users, DollarSign, Loader2, CheckCircle2, XCircle, Trash2, TrendingUp, BarChart3, Award } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';
import { API_BASE } from '../utils/apiClient';

const statusStyles = {
  DELIVERED: 'bg-[#F0FDF4] text-[#16A34A]',
  CONFIRMED: 'bg-emerald-50 text-emerald-700',
  CANCELLED: 'bg-red-50 text-red-600',
  PENDING: 'bg-[#FFFBEB] text-[#D97706]',
};
const PaidStyles = {
  Paid: 'bg-[#F0FDF4] text-[#16A34A]',
  Pending: 'bg-[#FFFBEB] text-[#D97706]',
};

const DashboardPage = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [todayOrders, setTodayOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const handleDeleteOrder = async (orderId) => {
    const previousOrders = todayOrders;
    setTodayOrders((prev) => prev.filter((o) => o.id !== orderId));

    try {
      const res = await axios.delete(
        `${API_BASE}/orders/${orderId}`,
        { withCredentials: true }
      );
      toast.success(res.data?.message || 'Order deleted successfully.');
    } catch (err) {
      setTodayOrders(previousOrders);
      toast.error(err.response?.data?.message || 'Failed to delete order.');
    }
  };

  const handleOrderStatus = async (orderId, newStatus) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await axios.patch(
        `${API_BASE}/orders/${orderId}/status`,
        { status: newStatus },
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast.success(res.data.message || `Order ${newStatus.toLowerCase()}!`);
        const updated = res.data.data;
        setTodayOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: updated?.status || newStatus,
                  isPaid: updated?.isPaid ?? (newStatus === 'CONFIRMED' ? true : o.isPaid),
                  isDelivered: updated?.isDelivered ?? o.isDelivered,
                }
              : o
          )
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  useEffect(() => {
    const backendUrl = API_BASE;

    axios
      .get(`${backendUrl}/overview`, { withCredentials: true })
      .then((overviewRes) => {
        if (overviewRes.data.success) {
          setDashboardData(overviewRes.data.data);
        } else {
          setError(overviewRes.data.message);
        }
      })
      .catch((err) => {
        console.error("Error fetching overview:", err);
        setError("Failed to load overview stats.");
      })
      .finally(() => {
        setIsLoading(false);
      });

    axios
      .get(`${backendUrl}/orders-all?limit=20`, { withCredentials: true })
      .then((ordersRes) => {
        if (ordersRes.data.success) {
          const allOrders = ordersRes.data.data.orders || [];
          const today = new Date();
          const filtered = allOrders.filter((order) => {
            if (!order.createdAt) return false;
            const d = new Date(order.createdAt);
            return (
              d.getDate() === today.getDate() &&
              d.getMonth() === today.getMonth() &&
              d.getFullYear() === today.getFullYear()
            );
          });
          setTodayOrders(filtered);
        }
      })
      .catch((err) => {
        console.error("Error fetching today's orders:", err);
      });
  }, []);

  const stats = [
    { label: "Total Revenue", value: dashboardData ? `Rs. ${Number(dashboardData.totalRevenue || 0).toLocaleString()}` : "Rs. 0", icon: DollarSign },
    { label: "Total Orders", value: dashboardData ? dashboardData.totalOrders : "0", icon: ShoppingCart },
    { label: "Total Products", value: dashboardData ? dashboardData.totalProducts : "0", icon: Package },
    { label: "Total Customers", value: dashboardData ? dashboardData.totalCustomers : "0", icon: Users },
  ];

  const lowStockProducts = Array.isArray(dashboardData?.lowStockProducts)
    ? dashboardData.lowStockProducts
    : [];

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white border border-[#E5E7EB] rounded-lg p-5"
            >
              <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#e6f4ff] mb-4">
                <Icon className="w-5 h-5 text-[#1677ff]" />
              </div>
              <p className="text-sm text-[#6B7280] mb-1">{stat.label}</p>
              <p className="text-2xl font-bold text-[#111827]">
                {isLoading ? "..." : stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Low-Stock & Out-of-Stock Alert Card (< 5 stock) */}
      {!isLoading && dashboardData && (
        <div className="bg-white border border-amber-200 rounded-lg p-5 mb-8 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#111827]">
                  Low-Stock &amp; Out-of-Stock Alerts (Stock &lt; 5)
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Products with fewer than 5 pieces left — restock promptly to avoid missed orders.
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                lowStockProducts.length > 0
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {lowStockProducts.length} {lowStockProducts.length === 1 ? 'Alert' : 'Alerts'}
            </span>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="text-xs text-emerald-700 bg-emerald-50/60 border border-emerald-100 rounded-lg px-4 py-3 font-medium">
              All products currently have 5 or more pieces in stock.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {lowStockProducts.map((item) => {
                const qty = Number(item.stock ?? 0);
                const isOut = qty <= 0;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-3 p-3 rounded-lg border ${
                      isOut
                        ? 'bg-red-50/60 border-red-200'
                        : 'bg-amber-50/50 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.productImg || '/logo.webp'}
                        alt={item.title || item.name}
                        className="w-11 h-11 rounded-md object-cover border border-gray-200 bg-white shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111827] truncate">
                          {item.title || item.name}
                        </p>
                        <p className="text-[11px] text-[#6B7280] truncate">
                          {item.category?.name || 'Uncategorized'} · Rs. {Number(item.price || 0).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        isOut
                          ? 'bg-red-600 text-white'
                          : 'bg-amber-100 text-amber-900 border border-amber-300'
                      }`}
                    >
                      {isOut ? 'Out of Stock' : `${qty} left`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mb-4 text-red-500 text-sm">
          {error}
        </div>
      )}

      {/* Sales Analytics & Charts */}
      {!isLoading && dashboardData && (() => {
        const monthly = dashboardData.monthlyRevenue || [];
        const maxMonthlyRev = Math.max(1, ...monthly.map((m) => Number(m.revenue || 0)));
        const statusCounts = dashboardData.ordersByStatus || {};
        const totalStatusCount = Math.max(
          1,
          Object.values(statusCounts).reduce((a, b) => a + Number(b || 0), 0)
        );
        const statusBars = [
          { key: 'PENDING', label: 'Pending', color: 'bg-amber-500' },
          { key: 'CONFIRMED', label: 'Confirmed', color: 'bg-blue-500' },
          { key: 'SHIPPED', label: 'Shipped', color: 'bg-indigo-500' },
          { key: 'DELIVERED', label: 'Delivered', color: 'bg-emerald-500' },
          { key: 'CANCELLED', label: 'Cancelled', color: 'bg-red-500' },
        ];
        const topProducts = dashboardData.topSellingProducts || [];

        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
            {/* Monthly Revenue Bar Chart */}
            <div className="lg:col-span-2 bg-white border border-[#E5E7EB] rounded-lg p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-orange-500" />
                  <h2 className="text-sm font-bold text-[#111827]">Monthly Revenue (Last 6 Months)</h2>
                </div>
                <span className="text-[11px] font-semibold text-[#6B7280]">Net PKR</span>
              </div>
              <div className="h-44 flex items-end gap-3 pt-4">
                {monthly.map((m) => {
                  const pct = Math.max(6, Math.round((Number(m.revenue || 0) / maxMonthlyRev) * 100));
                  return (
                    <div key={m.key} className="flex-1 flex flex-col items-center gap-1.5 group">
                      <span className="text-[10px] font-bold text-[#111827] opacity-0 group-hover:opacity-100 transition-opacity">
                        Rs. {Number(m.revenue || 0).toLocaleString()}
                      </span>
                      <div className="w-full h-32 flex items-end">
                        <div
                          style={{ height: `${m.revenue > 0 ? pct : 4}%` }}
                          title={`${m.month}: Rs. ${Number(m.revenue || 0).toLocaleString()} (${m.orders} orders)`}
                          className={`w-full rounded-t-md transition-all duration-300 ${
                            m.revenue > 0
                              ? 'bg-gradient-to-t from-orange-600 to-amber-400 group-hover:from-orange-500 group-hover:to-amber-300'
                              : 'bg-gray-200'
                          }`}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-[#6B7280]">{m.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Orders by Status Graph */}
            <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-bold text-[#111827]">Orders by Status</h2>
              </div>
              <div className="space-y-3">
                {statusBars.map((s) => {
                  const count = Number(statusCounts[s.key] || 0);
                  const widthPct = Math.round((count / totalStatusCount) * 100);
                  return (
                    <div key={s.key}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#374151]">{s.label}</span>
                        <span className="font-bold text-[#111827]">
                          {count} ({widthPct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${s.color} transition-all duration-500`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top-Selling Dresses */}
            <div className="lg:col-span-3 bg-white border border-[#E5E7EB] rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <Award className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-bold text-[#111827]">Top-Selling Dresses</h2>
              </div>
              {topProducts.length === 0 ? (
                <p className="text-xs text-[#6B7280]">No product sales recorded yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {topProducts.map((prod, idx) => (
                    <div
                      key={prod.id}
                      className="flex items-center gap-3 p-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA]"
                    >
                      <span className="text-xs font-black text-orange-500 w-4 shrink-0">
                        #{idx + 1}
                      </span>
                      <img
                        src={prod.productImg || '/logo.webp'}
                        alt={prod.title}
                        className="w-10 h-10 rounded-md object-cover border border-gray-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#111827] truncate">{prod.title}</p>
                        <p className="text-[11px] text-[#6B7280]">
                          {prod.unitsSold} sold · Rs. {Number(prod.revenue).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="p-6 border-b border-[#E5E7EB]">
          <h2 className="text-base font-bold text-[#111827]">Today's Orders</h2>
        </div>
        
        {isLoading ? (
          <div className="p-10 flex justify-center text-[#9CA3AF]">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : todayOrders.length === 0 ? (
          <div className="p-6">
            <p className="text-sm text-[#6B7280]">
              Nothing to show yet — new orders and updates will appear here.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-left text-[#6B7280]">
                <th className="px-5 py-3 font-semibold">Order</th>
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-5 py-3 font-semibold">Paid</th>
                <th className="px-5 py-3 font-semibold">Total</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {todayOrders.map((order) => {
                const status = (order.status || (order.isDelivered ? 'DELIVERED' : 'PENDING')).toUpperCase();
                const isBusy = updatingOrderId === order.id;
                
                return (
                  <tr key={order.id} className="border-b border-[#E5E7EB] last:border-0">
                    <td className="px-5 py-3 font-semibold text-[#111827]">
                      #{order.id.slice(0, 8)}
                    </td>
                    <td className="px-5 py-3 text-[#6B7280]">
                      {order.customer?.name || 'Unknown'}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${PaidStyles[order.isPaid ? 'Paid' : 'Pending']}`}
                      >
                        {order.isPaid ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[#111827]">
                      Rs. {Number(order.totalAmount || 0).toLocaleString()}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusStyles[status] || statusStyles.PENDING}`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isBusy || status === 'CONFIRMED'}
                          onClick={() => handleOrderStatus(order.id, 'CONFIRMED')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Confirm
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || status === 'CANCELLED'}
                          onClick={() => handleOrderStatus(order.id, 'CANCELLED')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteOrder(order.id)}
                          title="Delete Order"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
};

export default DashboardPage;