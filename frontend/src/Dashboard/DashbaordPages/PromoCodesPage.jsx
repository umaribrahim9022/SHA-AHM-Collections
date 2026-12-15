import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE } from '../../utils/apiClient';
import { toast } from 'sonner';
import { Tag, Plus, Trash2, Loader2, Power, Calendar, Percent } from 'lucide-react';

const BACKEND_URL = API_BASE;

const PromoCodesPage = () => {
  const [promos, setPromos] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    code: '',
    discountPercent: '',
    description: '',
    applicableFor: 'ALL',
    minOrderAmount: '',
    expiresAt: '',
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      axios.get(`${BACKEND_URL}/promo-codes`, { withCredentials: true }),
      axios.get(`${BACKEND_URL}/categories`, { withCredentials: true }),
    ])
      .then(([promoRes, catRes]) => {
        if (!active) return;
        if (promoRes.data?.success) setPromos(promoRes.data.data || []);
        if (catRes.data?.success) setCategories(catRes.data.data || []);
      })
      .catch(() => {
        if (active) toast.error('Failed to load promotion codes.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'code' ? value.toUpperCase() : value,
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.code.trim() || !formData.description.trim() || !formData.discountPercent) {
      toast.error('Please enter promo code, discount %, and purpose.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await axios.post(
        `${BACKEND_URL}/promo-codes`,
        {
          code: formData.code.trim(),
          discountPercent: Number(formData.discountPercent),
          description: formData.description.trim(),
          applicableFor: formData.applicableFor,
          minOrderAmount: formData.minOrderAmount ? Number(formData.minOrderAmount) : 0,
          expiresAt: formData.expiresAt || null,
        },
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast.success(res.data.message || 'Promo code created!');
        setPromos((prev) => [res.data.data, ...prev]);
        setFormData({
          code: '',
          discountPercent: '',
          description: '',
          applicableFor: 'ALL',
          minOrderAmount: '',
          expiresAt: '',
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create promo code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await axios.patch(
        `${BACKEND_URL}/promo-codes/${id}/toggle`,
        {},
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast.success(res.data.message);
        setPromos((prev) => prev.map((p) => (p.id === id ? res.data.data : p)));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update promo status.');
    }
  };

  const handleDelete = async (id) => {
    const previous = promos;
    setPromos((prev) => prev.filter((p) => p.id !== id));
    try {
      const res = await axios.delete(`${BACKEND_URL}/promo-codes/${id}`, {
        withCredentials: true,
      });
      toast.success(res.data?.message || 'Promo code deleted.');
    } catch (err) {
      setPromos(previous);
      toast.error(err.response?.data?.message || 'Failed to delete promo code.');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Create Promo Code Card */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <Tag className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#111827]">Create Promotion Code</h2>
            <p className="text-xs text-[#6B7280]">
              Set discount percentage, purpose (kis liye hai), category, and optional expiry date.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">
              Promo Code *
            </label>
            <input
              type="text"
              name="code"
              value={formData.code}
              onChange={handleChange}
              placeholder="e.g. EID20 or BRIDAL15"
              className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-orange-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">
              Discount (%) *
            </label>
            <div className="relative">
              <input
                type="number"
                name="discountPercent"
                min="1"
                max="95"
                value={formData.discountPercent}
                onChange={handleChange}
                placeholder="e.g. 15"
                className="w-full px-3.5 py-2.5 pr-9 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-orange-500"
                required
              />
              <Percent className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">
              Applicable For
            </label>
            <select
              name="applicableFor"
              value={formData.applicableFor}
              onChange={handleChange}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="ALL">All Products (Storewide)</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#111827] mb-1">
              Purpose / Reason (Kis liye hai) *
            </label>
            <input
              type="text"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="e.g. Eid Special Discount / Bridal Launch Offer / VIP Customer"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-orange-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Min Order (Rs.)
              </label>
              <input
                type="number"
                name="minOrderAmount"
                min="0"
                value={formData.minOrderAmount}
                onChange={handleChange}
                placeholder="0"
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Expiry (Optional)
              </label>
              <input
                type="date"
                name="expiresAt"
                value={formData.expiresAt}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-xs bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="md:col-span-3 flex justify-end pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Promo Code
            </button>
          </div>
        </form>
      </div>

      {/* Promo Codes Table */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#111827]">
            All Promotion Codes ({promos.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-left text-xs text-[#6B7280] bg-gray-50/50">
                <th className="px-5 py-3 font-semibold">Code</th>
                <th className="px-5 py-3 font-semibold">Purpose</th>
                <th className="px-5 py-3 font-semibold">For</th>
                <th className="px-5 py-3 font-semibold">Discount</th>
                <th className="px-5 py-3 font-semibold">Min Order</th>
                <th className="px-5 py-3 font-semibold">Uses</th>
                <th className="px-5 py-3 font-semibold">Expiry</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="9" className="px-5 py-8 text-center text-[#9CA3AF]">
                    <Loader2 className="w-5 h-5 animate-spin inline-block mr-2" />
                    Loading promo codes...
                  </td>
                </tr>
              ) : promos.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-5 py-8 text-center text-[#9CA3AF]">
                    No promotion codes created yet.
                  </td>
                </tr>
              ) : (
                promos.map((promo) => (
                  <tr key={promo.id} className="border-b border-[#E5E7EB] last:border-0 hover:bg-gray-50/50">
                    <td className="px-5 py-3 font-mono font-bold text-orange-600">
                      {promo.code}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#111827] max-w-[220px]">
                      {promo.description}
                    </td>
                    <td className="px-5 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700">
                        {promo.applicableFor === 'ALL' ? 'All Products' : promo.applicableFor}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-bold text-emerald-600">
                      {promo.discountPercent}% OFF
                    </td>
                    <td className="px-5 py-3 text-xs text-[#6B7280]">
                      {promo.minOrderAmount > 0 ? `Rs. ${Number(promo.minOrderAmount).toLocaleString()}` : 'None'}
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#111827]">
                      {promo.usageCount || 0}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#6B7280]">
                      {promo.expiresAt ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(promo.expiresAt).toLocaleDateString()}
                        </span>
                      ) : (
                        'No Expiry'
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          promo.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {promo.isActive ? 'Active' : 'Paused'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggle(promo.id)}
                          title={promo.isActive ? 'Pause Promo' : 'Activate Promo'}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:border-orange-400 text-xs font-semibold text-gray-700 cursor-pointer"
                        >
                          <Power className="w-3.5 h-3.5" />
                          {promo.isActive ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(promo.id)}
                          title="Delete Promo"
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PromoCodesPage;

