import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE } from '../../utils/apiClient';
import { toast } from 'sonner';
import { 
  Search, 
  X, 
  UserCheck, 
  Loader2, 
  UserPlus, 
  Trash2, 
  ShieldCheck, 
  Users, 
  ShoppingCart
} from 'lucide-react';

const BASE = API_BASE;

/* ─── Register New User Modal (Customer or Admin) ─────────────────── */
const CreateUserModal = ({ onClose, onUserCreated }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Customer',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${BASE}/customers/create`, formData, {
        withCredentials: true,
      });
      toast.success(res.data?.message || 'User registered successfully!');
      onUserCreated();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-xl shadow-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h3 className="text-base font-bold text-gray-900">Register New User</h3>
            <p className="text-xs text-gray-500">Create a customer or admin account directly.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-gray-700 mb-1">Full Name</label>
            <input
              type="text"
              placeholder="e.g. Ayesha Khan"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Email Address</label>
            <input
              type="email"
              placeholder="e.g. user@shaahm.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Password</label>
            <input
              type="password"
              placeholder="8-64 characters (A-Z, a-z, 0-9)"
              maxLength={64}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">User Role</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500 bg-white cursor-pointer"
            >
              <option value="Customer">Customer (Standard Shopper)</option>
              <option value="Admin">Admin (Full Dashboard Access)</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Register User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─── Main Users & Customers Page ─────────────────────────────────── */
const AllAdminsPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const fetchUsers = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await axios.get(`${BASE}/customers-all`, { withCredentials: true });
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setUsers(list);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load users list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    axios
      .get(`${BASE}/customers-all`, { withCredentials: true })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        setUsers(list);
      })
      .catch((err) => {
        if (!active) return;
        console.error(err);
        toast.error('Failed to load users list.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleRole = async (user) => {
    try {
      const res = await axios.patch(
        `${BASE}/customers/${user.id}/toggle-role`,
        {},
        { withCredentials: true }
      );
      toast.success(res.data?.message || 'User role updated!');
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role: res.data.data.role } : u))
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change role.');
    }
  };

  const handleDeleteUser = async (id) => {
    const previousUsers = users;
    setUsers((prev) => prev.filter((u) => u.id !== id));
    setDeleteConfirmId(null);

    try {
      const res = await axios.delete(`${BASE}/customers/${id}`, { withCredentials: true });
      toast.success(res.data?.message || 'User deleted successfully.');
    } catch (err) {
      setUsers(previousUsers);
      toast.error(err.response?.data?.message || 'Failed to delete user.');
    }
  };

  const filtered = users.filter((u) => {
    const matchSearch =
      (u.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === 'ALL' ? true : u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const totalCustomers = users.filter((u) => u.role === 'Customer').length;
  const totalAdmins = users.filter((u) => u.role === 'Admin').length;

  return (
    <div className="space-y-6 pb-12">
      {/* ─── Top Stats ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-500 font-semibold block">Total Users</span>
            <span className="text-2xl font-black text-gray-900">{users.length}</span>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-500 font-semibold block">Customers</span>
            <span className="text-2xl font-black text-gray-900">{totalCustomers}</span>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-500 font-semibold block">Store Admins</span>
            <span className="text-2xl font-black text-gray-900">{totalAdmins}</span>
          </div>
        </div>
      </div>

      {/* ─── Main Management Table ──────────────────────────────────── */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#E5E7EB] flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">Users &amp; Customer Accounts</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Manage accounts, promote staff to Admin, or register new users.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Role Filter */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="py-1.5 px-3 text-xs border border-gray-200 rounded-lg bg-white cursor-pointer"
            >
              <option value="ALL">All Roles</option>
              <option value="Customer">Customers Only</option>
              <option value="Admin">Admins Only</option>
            </select>

            {/* Register User Button */}
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Register User
            </button>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="p-12 flex justify-center text-gray-400">
            <Loader2 className="w-7 h-7 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500">
            No users found matching your criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E5E7EB] text-[#6B7280] uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-3.5">User Details</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Orders</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAFAFA] transition-colors">
                    {/* User */}
                    <td className="px-5 py-3.5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-gray-900">{u.name}</span>
                          {Number(u.totalSpend || 0) >= 25000 || Number(u._count?.orders || 0) >= 5 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              VIP
                            </span>
                          ) : null}
                          {Number(u._count?.orders || 0) >= 2 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-200">
                              Repeat Buyer
                            </span>
                          ) : null}
                        </div>
                        <span className="text-[11px] text-gray-500 block">{u.email}</span>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-600">
                          <span>Spend: <strong>Rs. {Number(u.totalSpend || 0).toLocaleString()}</strong></span>
                          {u.phone && <span>· {u.phone}</span>}
                          {(() => {
                            const digits = String(u.phone || '').replace(/\D/g, '');
                            if (!digits) return null;
                            const waPhone = digits.startsWith('92') ? digits : `92${digits.replace(/^0/, '')}`;
                            const waText = encodeURIComponent(
                              `Assalam-o-Alaikum ${u.name || 'Valued Customer'}, exclusive update from ShaAhm Collections!`
                            );
                            return (
                              <a
                                href={`https://wa.me/${waPhone}?text=${waText}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-emerald-600 hover:text-emerald-700 font-bold underline"
                              >
                                WhatsApp
                              </a>
                            );
                          })()}
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                          u.role === 'Admin'
                            ? 'bg-purple-100 text-purple-700 border border-purple-200'
                            : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {u.role === 'Admin' ? <ShieldCheck className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                        {u.role}
                      </span>
                    </td>

                    {/* Orders count */}
                    <td className="px-5 py-3.5 text-gray-600">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <ShoppingCart className="w-3.5 h-3.5 text-gray-400" />
                        {u._count?.orders ?? 0}
                      </span>
                    </td>

                    {/* Joined Date */}
                    <td className="px-5 py-3.5 text-gray-500 text-[11px]">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Toggle Role Button */}
                        <button
                          onClick={() => handleToggleRole(u)}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-md border transition-colors cursor-pointer ${
                            u.role === 'Admin'
                              ? 'text-gray-700 hover:bg-gray-100 border-gray-200'
                              : 'text-purple-700 bg-purple-50 hover:bg-purple-100 border-purple-200'
                          }`}
                          title={u.role === 'Admin' ? 'Demote to Customer' : 'Promote to Admin'}
                        >
                          {u.role === 'Admin' ? 'Make Customer' : 'Make Admin'}
                        </button>

                        {/* Delete User Button */}
                        {deleteConfirmId === u.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              className="px-2 py-1 text-[11px] bg-red-600 text-white font-bold rounded-md hover:bg-red-700"
                            >
                              Delete
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(null)}
                              className="px-2 py-1 text-[11px] bg-gray-200 text-gray-700 rounded-md"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirmId(u.id)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                            title="Delete User"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Register User Modal */}
      {showCreateModal && (
        <CreateUserModal
          onClose={() => setShowCreateModal(false)}
          onUserCreated={fetchUsers}
        />
      )}
    </div>
  );
};

export default AllAdminsPage;
