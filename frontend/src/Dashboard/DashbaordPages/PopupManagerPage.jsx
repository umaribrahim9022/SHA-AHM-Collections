import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { API_BASE, invalidateClientCache } from '../../utils/apiClient';
import { toast } from 'sonner';
import {
  Megaphone,
  Sparkles,
  Loader2,
  Search,
  Check,
  ImageIcon,
  Save,
  Eye,
  Tag,
  ShoppingBag,
  X,
} from 'lucide-react';

const BACKEND_URL = API_BASE;

const PopupManagerPage = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [allProducts, setAllProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');

  const [config, setConfig] = useState({
    isEnabled: true,
    heading: 'EXCLUSIVE LIMITED TIME OFFER',
    delaySeconds: 1,
    mode: 'auto-discounts',
    selectedProductIds: [],
    customBadge: 'SPECIAL OFFER',
    customTitle: 'New Bridal & Festive Collection',
    customDescription:
      'Discover handcrafted bridal lehengas, party wear & stitched suits with nationwide Cash on Delivery.',
    customImage: '/hero/dress-3.png',
    customCtaText: 'Shop Collection',
    customCtaLink: '/discounts',
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      axios.get(`${BACKEND_URL}/popup-settings`),
      axios.get(`${BACKEND_URL}/guest/products`),
    ])
      .then(([popupRes, prodRes]) => {
        if (!active) return;
        if (popupRes.data?.success && popupRes.data?.data) {
          const d = popupRes.data.data;
          setConfig({
            isEnabled: d.isEnabled ?? true,
            heading: d.heading || 'EXCLUSIVE LIMITED TIME OFFER',
            delaySeconds: d.delaySeconds ?? 1,
            mode: d.mode || 'auto-discounts',
            selectedProductIds: Array.isArray(d.selectedProductIds) ? d.selectedProductIds : [],
            customBadge: d.customBadge || '',
            customTitle: d.customTitle || '',
            customDescription: d.customDescription || '',
            customImage: d.customImage || '',
            customCtaText: d.customCtaText || 'Shop Now',
            customCtaLink: d.customCtaLink || '/discounts',
          });
        }
        if (prodRes.data?.success && Array.isArray(prodRes.data?.data)) {
          setAllProducts(prodRes.data.data);
        }
      })
      .catch(() => {
        if (active) toast.error('Failed to load popup settings.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return allProducts;
    return allProducts.filter((p) => {
      const title = (p.title || p.name || '').toLowerCase();
      const cat = (p.category?.name || '').toLowerCase();
      return title.includes(q) || cat.includes(q);
    });
  }, [allProducts, productSearch]);

  const toggleProductSelection = (id) => {
    setConfig((prev) => {
      const exists = prev.selectedProductIds.includes(id);
      if (exists) {
        return {
          ...prev,
          selectedProductIds: prev.selectedProductIds.filter((x) => x !== id),
        };
      }
      if (prev.selectedProductIds.length >= 6) {
        toast.error('You can select up to 6 products for the popup.');
        return prev;
      }
      return {
        ...prev,
        selectedProductIds: [...prev.selectedProductIds, id],
      };
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.');
      return;
    }

    setIsUploading(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await axios.post(
        `${BACKEND_URL}/upload-image`,
        { dataUrl, fileName: file.name },
        { withCredentials: true }
      );
      if (res.data?.success && res.data?.url) {
        setConfig((prev) => ({ ...prev, customImage: res.data.url }));
        toast.success('Popup image uploaded!');
      } else {
        throw new Error('Upload failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (config.mode === 'selected-products' && config.selectedProductIds.length === 0) {
      toast.error('Please select at least 1 product for "Selected Products" mode.');
      return;
    }
    if (config.mode === 'custom-announcement' && !config.customTitle.trim()) {
      toast.error('Please enter a title for your custom popup announcement.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await axios.put(`${BACKEND_URL}/popup-settings`, config, {
        withCredentials: true,
      });
      if (res.data?.success) {
        invalidateClientCache('/popup-settings');
        toast.success('Popup settings saved! Changes are live on the storefront.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save popup settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const previewProduct = useMemo(() => {
    if (config.mode === 'selected-products' && config.selectedProductIds.length > 0) {
      return allProducts.find((p) => p.id === config.selectedProductIds[0]) || null;
    }
    const discounted = [...allProducts]
      .filter((p) => Number(p.Discount) > 0)
      .sort((a, b) => Number(b.Discount) - Number(a.Discount));
    return discounted[0] || allProducts[0] || null;
  }, [config.mode, config.selectedProductIds, allProducts]);

  if (isLoading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-sm text-gray-500">
        <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
        Loading popup settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-orange-500" />
            Storefront Popup Manager
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Control when the homepage offer popup appears, its heading, and which products or custom offer it displays.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Controls */}
        <div className="xl:col-span-7 space-y-5">
          {/* Status & General Settings */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h2 className="text-sm font-bold text-gray-900">Popup Status</h2>
                <p className="text-xs text-gray-500">Turn the storefront welcome popup ON or OFF</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.isEnabled}
                onClick={() => setConfig((prev) => ({ ...prev, isEnabled: !prev.isEnabled }))}
                className={`relative inline-flex h-7 w-13 items-center rounded-full transition-colors cursor-pointer ${
                  config.isEnabled ? 'bg-orange-500' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    config.isEnabled ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Popup Top Bar Heading
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={config.heading}
                  onChange={(e) => setConfig((prev) => ({ ...prev, heading: e.target.value }))}
                  placeholder="e.g. EXCLUSIVE LIMITED TIME OFFER"
                  className="w-full px-3.5 py-2.5 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Delay (Seconds)
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={config.delaySeconds}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, delaySeconds: Number(e.target.value) }))
                  }
                  className="w-full px-3.5 py-2.5 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>
          </div>

          {/* Content Mode Selection */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-sm font-bold text-gray-900">What to Show in Popup</h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'auto-discounts',
                  title: 'Auto Top Discounts',
                  desc: 'Top 3 highest discounted products automatically',
                },
                {
                  id: 'selected-products',
                  title: 'Selected Products',
                  desc: 'Handpick specific dresses (up to 6)',
                },
                {
                  id: 'custom-announcement',
                  title: 'Custom Offer Banner',
                  desc: 'Custom heading, message, image & button',
                },
              ].map((m) => {
                const active = config.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, mode: m.id }))}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-orange-500 bg-orange-50/70 ring-1 ring-orange-500'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <p className="text-xs font-bold text-gray-900">{m.title}</p>
                    <p className="text-[11px] text-gray-500 mt-1 leading-snug">{m.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Mode: Selected Products Picker */}
            {config.mode === 'selected-products' && (
              <div className="pt-3 border-t border-gray-100 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-gray-700">
                    Select Products ({config.selectedProductIds.length} / 6 selected)
                  </p>
                  {config.selectedProductIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, selectedProductIds: [] }))}
                      className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      Clear selection
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search dresses by name or category..."
                    className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-xl">
                  {filteredProducts.map((prod) => {
                    const selected = config.selectedProductIds.includes(prod.id);
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => toggleProductSelection(prod.id)}
                        className={`w-full p-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                          selected ? 'bg-orange-50/60' : 'hover:bg-gray-50'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-orange-500 border-orange-500 text-white'
                              : 'border-gray-300 bg-white'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <img
                          src={prod.productImg || '/logo.jpg'}
                          alt={prod.title || prod.name}
                          className="w-10 h-10 rounded-lg object-cover bg-gray-100 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-gray-900 truncate">
                            {prod.title || prod.name}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            Rs. {Number(prod.price).toLocaleString()}
                            {Number(prod.Discount) > 0 ? ` · ${prod.Discount}% OFF` : ''}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mode: Custom Offer / Announcement */}
            {config.mode === 'custom-announcement' && (
              <div className="pt-3 border-t border-gray-100 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Badge Label (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={config.customBadge}
                      onChange={(e) => setConfig((prev) => ({ ...prev, customBadge: e.target.value }))}
                      placeholder="e.g. EID SALE 25% OFF"
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Offer Title *
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={config.customTitle}
                      onChange={(e) => setConfig((prev) => ({ ...prev, customTitle: e.target.value }))}
                      placeholder="e.g. Flat 20% Off Bridal Collection"
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Description / Message
                  </label>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={config.customDescription}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, customDescription: e.target.value }))
                    }
                    placeholder="Write your offer details or promo code..."
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-orange-500 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Popup Image (Upload or URL)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={config.customImage}
                      onChange={(e) => setConfig((prev) => ({ ...prev, customImage: e.target.value }))}
                      placeholder="/hero/dress-3.png or https://..."
                      className="flex-1 px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                    <label className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-800 cursor-pointer inline-flex items-center gap-1.5 shrink-0">
                      {isUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5" />
                      )}
                      Upload
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Button Text
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={config.customCtaText}
                      onChange={(e) => setConfig((prev) => ({ ...prev, customCtaText: e.target.value }))}
                      placeholder="e.g. Shop Collection"
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Button Link
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={config.customCtaLink}
                      onChange={(e) => setConfig((prev) => ({ ...prev, customCtaLink: e.target.value }))}
                      placeholder="/discounts or /new-arrivals"
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 disabled:opacity-50 transition-all cursor-pointer"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isSaving ? 'Saving...' : 'Save Popup Settings'}
          </button>
        </div>

        {/* Right: Live Preview */}
        <div className="xl:col-span-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-gray-600 uppercase tracking-wider">
            <Eye className="w-4 h-4 text-orange-500" />
            Live Storefront Preview
          </div>

          <div className="rounded-2xl border border-gray-200 bg-gray-100 p-5 flex items-center justify-center min-h-[340px]">
            {!config.isEnabled ? (
              <div className="text-center space-y-2 py-10">
                <p className="text-sm font-bold text-gray-700">Popup is Disabled</p>
                <p className="text-xs text-gray-500">
                  Visitors will not see any popup when opening the website.
                </p>
              </div>
            ) : (
              <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100">
                {/* Preview Top Bar */}
                <div className="bg-gradient-to-r from-[#17090e] via-[#260c16] to-[#17090e] px-5 py-3 flex items-center justify-between text-white">
                  <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider uppercase truncate">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">{config.heading || 'EXCLUSIVE OFFER'}</span>
                  </div>
                  <X className="w-4 h-4 text-white/70 shrink-0" />
                </div>

                {/* Preview Body */}
                <div className="p-5">
                  {config.mode === 'custom-announcement' ? (
                    <div className="flex flex-col sm:flex-row gap-4 items-center">
                      {config.customImage && (
                        <img
                          src={config.customImage}
                          alt="Popup preview"
                          className="w-28 h-28 rounded-2xl object-cover bg-gray-100 shrink-0"
                        />
                      )}
                      <div className="flex-1 text-center sm:text-left">
                        {config.customBadge && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 text-[10px] font-bold mb-2">
                            <Tag className="w-3 h-3" /> {config.customBadge}
                          </span>
                        )}
                        <h3 className="text-base font-black text-gray-900">
                          {config.customTitle || 'Your Offer Title'}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-3">
                          {config.customDescription || 'Your offer description will appear here.'}
                        </p>
                        <div className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 text-white text-xs font-bold">
                          {config.customCtaText || 'Shop Now'}
                        </div>
                      </div>
                    </div>
                  ) : previewProduct ? (
                    <div className="flex flex-col sm:flex-row gap-4 items-center">
                      <img
                        src={previewProduct.productImg || '/logo.jpg'}
                        alt={previewProduct.title}
                        className="w-28 h-28 rounded-2xl object-cover bg-gray-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        {Number(previewProduct.Discount) > 0 && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 text-[10px] font-bold mb-1.5">
                            <Tag className="w-3 h-3" /> {previewProduct.Discount}% OFF
                          </span>
                        )}
                        <h3 className="text-sm font-black text-gray-900 truncate">
                          {previewProduct.title || previewProduct.name}
                        </h3>
                        <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">
                          {previewProduct.description}
                        </p>
                        <p className="text-base font-black text-gray-900 mt-2">
                          Rs.{' '}
                          {Number(previewProduct.Discount) > 0
                            ? Math.round(
                                Number(previewProduct.price) *
                                  (1 - Number(previewProduct.Discount) / 100)
                              ).toLocaleString()
                            : Number(previewProduct.price).toLocaleString()}
                        </p>
                        <div className="mt-2.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 text-white text-xs font-bold">
                          <ShoppingBag className="w-3.5 h-3.5" /> Add To Cart
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 text-center py-6">
                      Select a product to preview.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};

export default PopupManagerPage;

