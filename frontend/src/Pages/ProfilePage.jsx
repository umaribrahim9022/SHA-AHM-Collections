import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import {
  User,
  Mail,
  ShieldCheck,
  Lock,
  Package,
  LogOut,
  Save,
  Eye,
  EyeOff,
  Loader2,
  ArrowLeft,
  Calendar,
  LayoutDashboard,
  ShoppingBag,
  CheckCircle2,
  Clock,
  Tag,
  Printer,
  Download,
  Truck,
  XCircle,
  MessageCircle,
  Ban,
} from 'lucide-react';
import Navbar from '../Home/NavBar';
import Footer from '../Home/Footer';
import { API_BASE } from '../utils/apiClient';
import { printOrderInvoice } from '../utils/invoiceGenerator';
import { setCredentials, clearCredentials } from '../Slice/AuthSlice';

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getTrackingStepIndex = (order) => {
  const status = String(order?.status || '').toUpperCase();
  if (status === 'CANCELLED' || status === 'CANCELED') return -1;
  if (order?.isDelivered || status === 'DELIVERED' || status === 'COMPLETED') return 3;
  if (status === 'SHIPPED' || status === 'OUT_FOR_DELIVERY') return 2;
  if (status === 'CONFIRMED' || status === 'PROCESSING') return 1;
  return 0;
};

const TRACKING_STEPS = [
  { key: 'PENDING', label: 'Pending', icon: ShoppingBag },
  { key: 'CONFIRMED', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'SHIPPED', label: 'Shipped', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: Package },
];

const CANCEL_REASONS = [
  'Changed my mind',
  'Ordered wrong size / item',
  'Found a better price elsewhere',
  'Delivery time is too long',
  'Entered wrong shipping address',
  'Other',
];

const getStepTimestamp = (order, stepKey) => {
  const history = Array.isArray(order?.statusHistory) ? order.statusHistory : [];
  const match = [...history].reverse().find((h) => String(h.status || '').toUpperCase() === stepKey);
  const rawDate =
    match?.changedAt ||
    (stepKey === 'PENDING'
      ? order?.createdAt
      : stepKey === 'SHIPPED'
      ? order?.shippedAt
      : stepKey === 'DELIVERED'
      ? order?.deliveredAt
      : null);
  if (!rawDate) return null;
  return new Date(rawDate).toLocaleString('en-PK', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getStatusBadgeStyle = (status = 'PENDING') => {
  const s = String(status).toUpperCase();
  if (s === 'DELIVERED' || s === 'COMPLETED') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
  }
  if (s === 'CANCELLED' || s === 'CANCELED') {
    return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30';
  }
  if (s === 'SHIPPED' || s === 'CONFIRMED' || s === 'PROCESSING') {
    return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30';
  }
  return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
};

const ProfilePage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const wishlistCount = useSelector((state) => state.cart?.wishlistItems?.length || 0);

  const tabParam = searchParams.get('tab');
  const activeTab = ['profile', 'security', 'orders'].includes(tabParam) ? tabParam : 'profile';
  const [profileData, setProfileData] = useState(user);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  // Edit Name & Delivery Address state
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [phoneInput, setPhoneInput] = useState(user?.phone || '');
  const [addressInput, setAddressInput] = useState(user?.address || '');
  const [cityInput, setCityInput] = useState(user?.city || '');
  const [isSavingName, setIsSavingName] = useState(false);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [isChangingPwd, setIsChangingPwd] = useState(false);

  // Orders state
  const [orders, setOrders] = useState([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [ordersLoaded, setOrdersLoaded] = useState(false);

  // Customer Cancel Modal & PDF Download state
  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [cancelReasonSelect, setCancelReasonSelect] = useState(CANCEL_REASONS[0]);
  const [cancelCustomReason, setCancelCustomReason] = useState('');
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);
  const [downloadingPdfId, setDownloadingPdfId] = useState(null);

  useEffect(() => {
    document.title = 'My Profile | ShaAhm Collections';
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      toast.error('Please login to view your profile.');
      navigate('/login');
      return;
    }

    let cancelled = false;
    const fetchProfile = async () => {
      setIsLoadingProfile(true);
      try {
        const res = await axios.get(`${API_BASE}/auth/me`, { withCredentials: true });
        if (!cancelled && res.data?.success && res.data?.user) {
          setProfileData(res.data.user);
          setNameInput(res.data.user.name || '');
          setPhoneInput(res.data.user.phone || '');
          setAddressInput(res.data.user.address || '');
          setCityInput(res.data.user.city || '');
          dispatch(setCredentials({ user: { ...user, ...res.data.user } }));
        }
      } catch (err) {
        if (!cancelled && err.response?.status === 401) {
          dispatch(clearCredentials());
          toast.error('Your session expired. Please login again.');
          navigate('/login');
        }
      } finally {
        if (!cancelled) setIsLoadingProfile(false);
      }
    };

    fetchProfile();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (activeTab !== 'orders' || !isAuthenticated || ordersLoaded) return;

    let cancelled = false;
    const fetchOrders = async () => {
      setIsLoadingOrders(true);
      try {
        const res = await axios.get(`${API_BASE}/auth/my-orders`, { withCredentials: true });
        if (!cancelled && res.data?.success) {
          setOrders(res.data.data || []);
          setOrdersLoaded(true);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(err.response?.data?.message || 'Failed to load your orders.');
        }
      } finally {
        if (!cancelled) setIsLoadingOrders(false);
      }
    };

    fetchOrders();
    return () => {
      cancelled = true;
    };
  }, [activeTab, isAuthenticated, ordersLoaded]);

  const handleTabChange = (tab) => {
    setSearchParams({ tab }, { replace: true });
  };

  const handleUpdateName = async (e) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (cleaned.length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }

    setIsSavingName(true);
    try {
      const res = await axios.put(
        `${API_BASE}/auth/profile`,
        {
          name: cleaned,
          phone: phoneInput.trim(),
          address: addressInput.trim(),
          city: cityInput.trim(),
        },
        { withCredentials: true }
      );
      if (res.data?.success && res.data?.user) {
        const updatedUser = { ...profileData, ...res.data.user };
        setProfileData(updatedUser);
        setNameInput(updatedUser.name);
        setPhoneInput(updatedUser.phone || '');
        setAddressInput(updatedUser.address || '');
        setCityInput(updatedUser.city || '');
        dispatch(setCredentials({ user: updatedUser }));
        toast.success('Profile & delivery address saved!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update name.');
    } finally {
      setIsSavingName(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      toast.error('Password must include an uppercase letter, lowercase letter, and number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirm password do not match.');
      return;
    }

    setIsChangingPwd(true);
    try {
      const res = await axios.put(
        `${API_BASE}/auth/change-password`,
        { currentPassword, newPassword },
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast.success('Password changed successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setIsChangingPwd(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API_BASE}/auth/logout`, {}, { withCredentials: true });
    } catch {
      // Clear local session even if token already expired
    } finally {
      dispatch(clearCredentials());
      toast.success('Logged out successfully.');
      navigate('/');
    }
  };

  const handleDownloadInvoicePdf = async (order) => {
    setDownloadingPdfId(order.id);
    try {
      const res = await axios.get(`${API_BASE}/orders/${order.id}/invoice`, {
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

  const openCancelModal = (order) => {
    setCancelModalOrder(order);
    setCancelReasonSelect(CANCEL_REASONS[0]);
    setCancelCustomReason('');
  };

  const handleConfirmCustomerCancel = async (e) => {
    e.preventDefault();
    if (!cancelModalOrder) return;
    const finalReason =
      cancelReasonSelect === 'Other' ? cancelCustomReason.trim() : cancelReasonSelect;
    if (!finalReason) {
      toast.error('Please enter a reason for cancellation.');
      return;
    }

    setIsCancellingOrder(true);
    try {
      const res = await axios.patch(
        `${API_BASE}/orders/${cancelModalOrder.id}/cancel`,
        { cancelReason: finalReason },
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast.success(res.data.message || 'Your order has been cancelled.');
        const updated = res.data.data;
        setOrders((prev) =>
          prev.map((o) =>
            o.id === cancelModalOrder.id
              ? {
                  ...o,
                  ...updated,
                  status: 'CANCELLED',
                  cancelReason: finalReason,
                }
              : o
          )
        );
        setCancelModalOrder(null);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel this order.');
    } finally {
      setIsCancellingOrder(false);
    }
  };

  if (!isAuthenticated) return null;

  const displayName = profileData?.name || user?.name || 'Customer';
  const displayEmail = profileData?.email || user?.email || '';
  const displayRole = profileData?.role || user?.role || 'Customer';
  const isAdmin = displayRole === 'Admin';
  const memberSince = profileData?.createdAt
    ? new Date(profileData.createdAt).toLocaleDateString('en-PK', {
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-gray-900 font-sans antialiased flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-orange-500 mb-5 sm:mb-6 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Store
        </button>

        {/* Top Profile Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-[#17090e] via-[#2b0d18] to-[#17090e] border border-[#e0a458]/25 p-4 sm:p-8 text-white shadow-xl mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#e0a458] to-orange-500 text-[#1a0a10] font-black text-2xl sm:text-3xl flex items-center justify-center shadow-lg shrink-0">
                {getInitials(displayName)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-black text-white truncate">
                    {displayName}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#e0a458]/20 text-[#e0a458] border border-[#e0a458]/40">
                    {displayRole}
                  </span>
                  {profileData?.isVerified && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      <CheckCircle2 className="w-3 h-3" /> Verified
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-white/75 mt-1 truncate">{displayEmail}</p>
                {memberSince && (
                  <p className="text-[11px] text-white/55 mt-1.5 inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#e0a458]" />
                    Member since {memberSince}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isAdmin && (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#e0a458] hover:bg-[#eab56d] text-[#1a0a10] text-xs font-bold transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" /> Admin Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-red-500/80 text-white text-xs font-bold border border-white/15 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/10">
            <div className="rounded-xl bg-white/5 px-4 py-3 border border-white/10">
              <p className="text-[11px] text-white/60 font-medium">Total Orders</p>
              <p className="text-lg font-black text-white mt-0.5">
                {profileData?.ordersCount ?? orders.length}
              </p>
            </div>
            <div className="rounded-xl bg-white/5 px-4 py-3 border border-white/10">
              <p className="text-[11px] text-white/60 font-medium">Saved Wishlist</p>
              <p className="text-lg font-black text-white mt-0.5">{wishlistCount}</p>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl bg-white/5 px-4 py-3 border border-white/10">
              <p className="text-[11px] text-white/60 font-medium">Account Status</p>
              <p className="text-sm font-bold text-emerald-300 mt-1 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Active & Protected
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-200 dark:border-white/10 pb-3">
          {[
            { id: 'profile', label: 'Profile Settings', icon: User },
            { id: 'security', label: 'Change Password', icon: Lock },
            { id: 'orders', label: 'My Orders', icon: Package },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                    : 'bg-gray-100 dark:bg-[#2b0c16] text-gray-700 dark:text-[#f5f0e8] hover:bg-gray-200 dark:hover:bg-[#3a1220]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Profile Settings */}
        {activeTab === 'profile' && (
          <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#240913] p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 dark:text-[#f5f0e8] mb-1">
              Personal Information
            </h2>
            <p className="text-xs text-gray-500 mb-6">
              Update your display name shown across your account and orders.
            </p>

            {isLoadingProfile ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-gray-400">
                <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
                Loading profile details...
              </div>
            ) : (
              <form onSubmit={handleUpdateName} className="space-y-5 max-w-lg">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-[#f5f0e8] mb-1.5">
                    Full Name / Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Enter your name"
                      maxLength={100}
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#1a060d] text-sm text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-[#f5f0e8] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={displayEmail}
                      disabled
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-[#16050b] text-sm text-gray-500 cursor-not-allowed"
                    />
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Email is linked to your verified account and cannot be changed directly.
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-100 dark:border-white/10">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-orange-500 mb-3">
                    Saved Delivery Address (Auto-fills at Checkout)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-[#f5f0e8] mb-1.5">
                        Phone / WhatsApp Number
                      </label>
                      <input
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="03XX-XXXXXXX"
                        maxLength={30}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#1a060d] text-sm text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-[#f5f0e8] mb-1.5">
                        City
                      </label>
                      <input
                        type="text"
                        value={cityInput}
                        onChange={(e) => setCityInput(e.target.value)}
                        placeholder="Lahore, Karachi, Islamabad..."
                        maxLength={80}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#1a060d] text-sm text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-[#f5f0e8] mb-1.5">
                      Complete Street / House Address
                    </label>
                    <textarea
                      rows={2}
                      value={addressInput}
                      onChange={(e) => setAddressInput(e.target.value)}
                      placeholder="House #, Street, Sector / Town..."
                      maxLength={300}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#1a060d] text-sm text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={
                    isSavingName ||
                    (nameInput.trim() === displayName &&
                      phoneInput.trim() === (profileData?.phone || '') &&
                      addressInput.trim() === (profileData?.address || '') &&
                      cityInput.trim() === (profileData?.city || ''))
                  }
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-md shadow-orange-500/20 transition-all cursor-pointer"
                >
                  {isSavingName ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {isSavingName ? 'Saving Changes...' : 'Save Profile & Address'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Tab 2: Change Password */}
        {activeTab === 'security' && (
          <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#240913] p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 dark:text-[#f5f0e8] mb-1">
              Change Password
            </h2>
            <p className="text-xs text-gray-500 mb-6">
              Use at least 8 characters with an uppercase letter, lowercase letter, and a number.
            </p>

            <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-[#f5f0e8] mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showCurrentPwd ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    required
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#1a060d] text-sm text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-[#f5f0e8] mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showNewPwd ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    maxLength={64}
                    required
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#1a060d] text-sm text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-[#f5f0e8] mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showNewPwd ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    maxLength={64}
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#1a060d] text-sm text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isChangingPwd}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition-all cursor-pointer"
              >
                {isChangingPwd ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                {isChangingPwd ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          </div>
        )}

        {/* Tab 3: My Orders */}
        {activeTab === 'orders' && (
          <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#240913] p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 dark:text-[#f5f0e8] mb-1">
              My Order History
            </h2>
            <p className="text-xs text-gray-500 mb-6">
              Track all orders placed from your account.
            </p>

            {isLoadingOrders ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-gray-400">
                <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
                Loading your orders...
              </div>
            ) : orders.length === 0 ? (
              <div className="py-12 text-center">
                <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-sm font-bold text-gray-700 dark:text-[#f5f0e8]">
                  No orders yet
                </p>
                <p className="text-xs text-gray-400 mt-1 mb-4">
                  Explore our latest collections and place your first order.
                </p>
                <Link
                  to="/new-arrivals"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-colors"
                >
                  Shop New Arrivals
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const items = order.orderItems || [];
                  const subtotal =
                    order.subtotal != null
                      ? Number(order.subtotal)
                      : items.reduce(
                          (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
                          0
                        );
                  const discountPct = Number(order.discountPercent || 0);
                  const discountAmt =
                    order.discountAmount != null
                      ? Number(order.discountAmount)
                      : discountPct > 0
                      ? Math.round((subtotal * discountPct) / 100)
                      : 0;
                  const deliveryFee = Number(order.deliveryCharges || 0);
                  const finalTotal =
                    order.totalAmount != null
                      ? Number(order.totalAmount)
                      : Math.max(0, subtotal - discountAmt + deliveryFee);
                  const trackingStep = getTrackingStepIndex(order);
                  const normalizedStatus = String(order.status || 'PENDING').toUpperCase();
                  const orderCode =
                    order.orderNumber || `ORD-${String(order.id).slice(-8).toUpperCase()}`;
                  const whatsappHref =
                    'https://wa.me/923001234567?text=' +
                    encodeURIComponent(
                      `Assalam-o-Alaikum ShaAhm Collections! I need help with my order ${orderCode} (Status: ${normalizedStatus}).`
                    );

                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-gray-100 dark:border-white/10 bg-gray-50 dark:bg-[#1a060d] p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-gray-200 dark:border-white/10">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs font-extrabold text-gray-900 dark:text-white">
                              {orderCode}
                            </p>
                            {order.paymentMethod && (
                              <span className="px-2 py-0.5 rounded-md bg-gray-200/70 dark:bg-white/10 text-[10px] font-bold text-gray-700 dark:text-gray-300">
                                {order.paymentMethod}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {new Date(order.createdAt).toLocaleString('en-PK', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={downloadingPdfId === order.id}
                            onClick={() => handleDownloadInvoicePdf(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border border-orange-200 dark:border-orange-500/30 bg-orange-50 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 hover:bg-orange-100 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {downloadingPdfId === order.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Download className="w-3 h-3" />
                            )}
                            Download PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const ok = printOrderInvoice(order, {
                                name: displayName,
                                email: displayEmail,
                              });
                              if (!ok) {
                                toast.error('Popup blocked! Please allow popups to print invoice.');
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#240913] text-gray-700 dark:text-[#f5f0e8] hover:border-orange-500 hover:text-orange-500 transition-colors cursor-pointer"
                          >
                            <Printer className="w-3 h-3" />
                            Print
                          </button>
                          <span
                            className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${getStatusBadgeStyle(
                              normalizedStatus
                            )}`}
                          >
                            {normalizedStatus}
                          </span>
                        </div>
                      </div>

                      {/* Order Tracking Timeline */}
                      {trackingStep === -1 ? (
                        <div className="mb-4 px-3.5 py-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-xs text-red-700 dark:text-red-300 space-y-1">
                          <div className="flex items-center gap-2 font-bold">
                            <XCircle className="w-4 h-4 shrink-0" />
                            This order was cancelled
                            {order.cancelledAt
                              ? ` on ${new Date(order.cancelledAt).toLocaleString('en-PK', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}`
                              : '.'}
                          </div>
                          {order.cancelReason && (
                            <p className="text-[11px] text-red-600 dark:text-red-300/90 pl-6">
                              Reason: <span className="font-semibold">{order.cancelReason}</span>
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="mb-4 py-3 px-2 sm:px-4 rounded-xl bg-white dark:bg-[#240913] border border-gray-100 dark:border-white/10">
                          <div className="relative flex items-center justify-between">
                            {/* Connector Track */}
                            <div className="absolute left-4 right-4 top-3.5 h-0.5 bg-gray-200 dark:bg-white/10" />
                            <div
                              className="absolute left-4 top-3.5 h-0.5 bg-gradient-to-r from-orange-500 to-emerald-500 transition-all duration-500"
                              style={{
                                width: `calc(${(trackingStep / (TRACKING_STEPS.length - 1)) * 100}% - 16px)`,
                              }}
                            />

                            {TRACKING_STEPS.map((step, idx) => {
                              const StepIcon = step.icon;
                              const completed = idx <= trackingStep;
                              const isCurrent = idx === trackingStep;
                              const stepTime = getStepTimestamp(order, step.key);
                              return (
                                <div key={step.key} className="relative z-10 flex flex-col items-center text-center">
                                  <div
                                    className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all ${
                                      completed
                                        ? 'bg-orange-500 border-orange-500 text-white shadow-sm'
                                        : 'bg-white dark:bg-[#1a060d] border-gray-300 dark:border-white/20 text-gray-400'
                                    } ${isCurrent ? 'ring-4 ring-orange-500/20' : ''}`}
                                  >
                                    <StepIcon className="w-3.5 h-3.5" />
                                  </div>
                                  <span
                                    className={`mt-1.5 text-[10px] font-bold ${
                                      completed
                                        ? 'text-gray-900 dark:text-[#f5f0e8]'
                                        : 'text-gray-400'
                                    }`}
                                  >
                                    {step.label}
                                  </span>
                                  {stepTime && (
                                    <span className="text-[9px] text-gray-400 mt-0.5 hidden sm:block">
                                      {stepTime}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Courier & Tracking Info when Shipped/Delivered */}
                          {(order.courierName || order.trackingNumber) && (
                            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-300">
                                <Truck className="w-3.5 h-3.5" />
                                Courier: <strong>{order.courierName || 'Standard Courier'}</strong>
                              </span>
                              {order.trackingNumber && (
                                <span className="px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-200 font-mono font-bold">
                                  Tracking #: {order.trackingNumber}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-2.5">
                        {items.map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={item.product?.productImg || '/logo.webp'}
                                alt={item.product?.title || item.product?.name || 'Product'}
                                className="w-11 h-11 rounded-lg object-cover border border-gray-200 dark:border-white/10 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-gray-900 dark:text-[#f5f0e8] truncate">
                                  {item.product?.title || item.product?.name || 'Dress'}
                                </p>
                                <p className="text-[11px] text-gray-400">
                                  {item.variant ? `Size/Variant: ${item.variant} • ` : ''}
                                  Qty: {item.quantity} × Rs. {Number(item.price).toLocaleString()}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-bold text-gray-900 dark:text-white shrink-0">
                              Rs. {(Number(item.price) * Number(item.quantity)).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {order.promoCode && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-500 text-[10px] font-bold">
                              <Tag className="w-3 h-3" /> {order.promoCode}
                              {discountPct > 0 ? ` (${discountPct}% OFF)` : ''}
                            </span>
                          )}

                          {normalizedStatus === 'PENDING' ? (
                            <button
                              type="button"
                              onClick={() => openCancelModal(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-300 hover:bg-red-100 text-[11px] font-bold transition-colors cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              Cancel Order
                            </button>
                          ) : normalizedStatus !== 'CANCELLED' ? (
                            <a
                              href={whatsappHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-[11px] font-bold transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              Contact us on WhatsApp
                            </a>
                          ) : null}
                        </div>

                        <div className="text-right">
                          {deliveryFee > 0 && (
                            <p className="text-[10px] text-gray-400">
                              Includes Rs. {deliveryFee.toLocaleString()} shipping
                            </p>
                          )}
                          <p className="text-sm font-black text-orange-500">
                            Total: Rs. {Math.round(finalTotal).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Customer Cancel Order Modal */}
      {cancelModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#240913] border border-gray-200 dark:border-white/15 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                  Cancel Order{' '}
                  {cancelModalOrder.orderNumber ||
                    `ORD-${String(cancelModalOrder.id).slice(-8).toUpperCase()}`}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Orders can only be cancelled while still Pending. Please tell us why you are cancelling:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelModalOrder(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmCustomerCancel} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-[#f5f0e8] mb-1.5">
                  Reason for Cancellation
                </label>
                <select
                  value={cancelReasonSelect}
                  onChange={(e) => setCancelReasonSelect(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#1a060d] text-xs font-medium text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                >
                  {CANCEL_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </div>

              {cancelReasonSelect === 'Other' && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-[#f5f0e8] mb-1.5">
                    Please specify your reason
                  </label>
                  <textarea
                    rows={3}
                    value={cancelCustomReason}
                    onChange={(e) => setCancelCustomReason(e.target.value)}
                    placeholder="Tell us why you would like to cancel this order..."
                    maxLength={250}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#1a060d] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isCancellingOrder}
                  onClick={() => setCancelModalOrder(null)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-white/15 text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer"
                >
                  Keep Order
                </button>
                <button
                  type="submit"
                  disabled={isCancellingOrder}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-red-600/20 cursor-pointer"
                >
                  {isCancellingOrder ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Ban className="w-3.5 h-3.5" />
                  )}
                  {isCancellingOrder ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default ProfilePage;
