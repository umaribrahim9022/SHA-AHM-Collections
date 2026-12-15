import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  ImageIcon, 
  ChevronDown, 
  Flame, 
  Pencil, 
  Trash2, 
  Search, 
  Loader2 
} from 'lucide-react';
import Input from '../../Components/Input';
import Button from '../../Components/Button';
import axios from 'axios';
import { API_BASE, invalidateClientCache } from '../../utils/apiClient';
import { toast } from 'sonner';

const BACKEND_URL = API_BASE;

const CreateProductsPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    discount: '',
    stock: '25',
    title: '',
    description: '',
    CategoryId: '',
    isTrending: false,
  });
  const [uploadedImages, setUploadedImages] = useState([]);
  const [urlInput, setUrlInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const fileInputRef = useRef(null);

  // Products List & Management State
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');

  // Edit Modal State
  const [editingProduct, setEditingProduct] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [isUpdating, setIsUpdating] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Quick Price & Discount Bulk Editor State
  const [showQuickEditor, setShowQuickEditor] = useState(false);
  const [quickEdits, setQuickEdits] = useState({});
  const [isSavingQuickEdits, setIsSavingQuickEdits] = useState(false);

  const fetchProducts = async () => {
    setProductsLoading(true);
    try {
      const res = await axios.get(`${BACKEND_URL}/guest/products`);
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setProducts(list);
    } catch (err) {
      console.error("Failed to load products:", err);
      toast.error('Failed to load products list');
    } finally {
      setProductsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    axios
      .get(`${BACKEND_URL}/categories`, { withCredentials: true })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        setCategories(list.sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });

    axios
      .get(`${BACKEND_URL}/guest/products`)
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        setProducts(list);
      })
      .catch((err) => {
        if (!active) return;
        console.error("Failed to load products:", err);
        toast.error('Failed to load products list');
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
  };

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = 10 - uploadedImages.length;
    if (remaining <= 0) {
      setUploadError('Maximum 10 images allowed per product.');
      return;
    }

    const selected = files.slice(0, remaining);
    if (files.length > remaining) {
      toast.warning(`Only ${remaining} more image(s) can be added (max 10).`);
    }

    const validFiles = selected.filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      setUploadError('Please select valid image files (PNG, JPG, WEBP).');
      return;
    }

    setUploadError('');
    setIsUploading(true);
    try {
      const newUrls = [];
      for (const file of validFiles) {
        const dataUrl = await readFileAsDataUrl(file);
        const res = await axios.post(
          `${BACKEND_URL}/upload-image`,
          { dataUrl, fileName: file.name },
          { withCredentials: true }
        );
        if (res.data?.success && res.data?.url) {
          newUrls.push(res.data.url);
        }
      }
      if (newUrls.length === 0) throw new Error('Upload failed');
      setUploadedImages((prev) => [...prev, ...newUrls].slice(0, 10));
    } catch (err) {
      setUploadError(err.response?.data?.message || 'Image upload failed. You can paste an image URL directly instead.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (uploadedImages.length >= 10) {
      setUploadError('Maximum 10 images allowed per product.');
      return;
    }
    if (uploadedImages.includes(trimmed)) {
      setUploadError('This image URL is already added.');
      return;
    }
    setUploadError('');
    setUploadedImages((prev) => [...prev, trimmed]);
    setUrlInput('');
  };

  const removeImageAt = (index) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== index));
    setUploadError('');
  };

  const removeImage = () => {
    setUploadedImages([]);
    setUrlInput('');
    setUploadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.CategoryId) {
      toast.error('Please select a category.');
      return;
    }

    if (uploadedImages.length < 1) {
      setUploadError('Please upload or add at least 1 product image (max 10).');
      return;
    }

    if (uploadedImages.length > 10) {
      setUploadError('Maximum 10 images allowed per product.');
      return;
    }

    setIsLoading(true);
    try {
      const payload = { 
        ...formData, 
        productImg: uploadedImages[0],
        images: uploadedImages,
        price: Number(formData.price), 
        Discount: Number(formData.discount),
        stock: formData.stock === '' ? 25 : Math.max(0, Math.floor(Number(formData.stock))),
        isTrending: Boolean(formData.isTrending)
      };

      await axios.post(`${BACKEND_URL}/createProduct`, payload, {
        withCredentials: true,
      });
      invalidateClientCache('/storefront/home', '/products', '/categories');

      toast.success('Product Created Successfully!');
      setFormData({ 
        name: '', 
        title: '', 
        price: '', 
        discount: '', 
        stock: '25',
        description: '', 
        CategoryId: '', 
        isTrending: false 
      });
      removeImage();
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to Create Product');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle Trending Handler
  const handleToggleTrending = async (product) => {
    try {
      const res = await axios.patch(
        `${BACKEND_URL}/products/${product.id}/toggle-trending`,
        {},
        { withCredentials: true }
      );
      toast.success(res.data?.message || 'Trending status updated!');
      invalidateClientCache('/storefront/home', '/products/trending', `/product/${product.id}`);
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, isTrending: !p.isTrending } : p))
      );
    } catch {
      toast.error('Failed to update trending status');
    }
  };

  // Delete Product Handler
  const handleDeleteProduct = async (id) => {
    try {
      await axios.delete(`${BACKEND_URL}/products/${id}`, {
        withCredentials: true,
      });
      toast.success('Product deleted successfully');
      invalidateClientCache('/storefront/home', '/products', '/categories', `/product/${id}`);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setDeleteConfirmId(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete product');
    }
  };

  // Edit Modal Handlers
  const openEditModal = (product) => {
    setEditingProduct(product);
    setEditFormData({
      name: product.name || '',
      title: product.title || '',
      price: product.price || '',
      Discount: product.Discount || 0,
      stock: typeof product.stock === 'number' ? product.stock : Number(product.stock ?? 25),
      description: product.description || '',
      CategoryId: product.CategoryId || '',
      productImg: product.productImg || '',
      isTrending: Boolean(product.isTrending),
    });
  };

  const handleDuplicateProduct = (product) => {
    const existingImages = Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : product.productImg
      ? [product.productImg]
      : [];
    setFormData({
      name: product.name ? `${product.name} (Copy)` : '',
      price: product.price ?? '',
      discount: product.Discount ?? 0,
      stock: typeof product.stock === 'number' ? String(product.stock) : '25',
      title: product.title ? `${product.title} - New Color` : '',
      description: product.description || '',
      CategoryId: product.CategoryId || '',
      isTrending: Boolean(product.isTrending),
    });
    setUploadedImages(existingImages.slice(0, 10));
    setUploadError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast.success(`Duplicated "${product.title || product.name}" into the form — update color/title or price and publish.`);
  };

  const handleQuickFieldChange = (productId, field, value) => {
    setQuickEdits((prev) => ({
      ...prev,
      [productId]: {
        ...(prev[productId] || {}),
        [field]: value,
      },
    }));
  };

  const handleSaveQuickEdits = async () => {
    const changedProducts = filteredProducts.filter((p) => {
      const draft = quickEdits[p.id];
      if (!draft) return false;
      const nextPrice = Number(draft.price);
      const nextDiscount = Number(draft.Discount);
      const nextStock = Math.max(0, Math.floor(Number(draft.stock ?? 0)));
      return (
        (Number.isFinite(nextPrice) && nextPrice > 0 && nextPrice !== Number(p.price)) ||
        (Number.isFinite(nextDiscount) && nextDiscount !== Number(p.Discount || 0)) ||
        nextStock !== Number(p.stock ?? 0)
      );
    });

    if (changedProducts.length === 0) {
      toast.info('No price, discount, or stock changes detected.');
      return;
    }

    setIsSavingQuickEdits(true);
    try {
      const updatedMap = new Map();
      for (const p of changedProducts) {
        const draft = quickEdits[p.id];
        const payload = {
          price: Number(draft.price) > 0 ? Number(draft.price) : Number(p.price),
          Discount: Math.min(100, Math.max(0, Number(draft.Discount) || 0)),
          stock: Math.max(0, Math.floor(Number(draft.stock ?? p.stock ?? 0))),
        };
        const res = await axios.put(`${BACKEND_URL}/products/${p.id}`, payload, {
          withCredentials: true,
        });
        if (res.data?.data) {
          updatedMap.set(p.id, res.data.data);
        }
      }

      invalidateClientCache('/storefront/home', '/products', '/categories');
      setProducts((prev) => prev.map((p) => updatedMap.get(p.id) || p));
      toast.success(`Updated ${changedProducts.length} product(s) from Quick Editor!`);
      setShowQuickEditor(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save quick edits.');
    } finally {
      setIsSavingQuickEdits(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    try {
      const payload = {
        ...editFormData,
        price: Number(editFormData.price),
        Discount: Number(editFormData.Discount),
        stock: Math.max(0, Math.floor(Number(editFormData.stock ?? 0))),
        isTrending: Boolean(editFormData.isTrending),
      };

      const res = await axios.put(`${BACKEND_URL}/products/${editingProduct.id}`, payload, {
        withCredentials: true,
      });

      toast.success(res.data?.message || 'Product updated successfully!');
      invalidateClientCache('/storefront/home', '/products', '/categories', `/product/${editingProduct.id}`);
      setProducts((prev) =>
        prev.map((p) => (p.id === editingProduct.id ? res.data.data : p))
      );
      setEditingProduct(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update product');
    } finally {
      setIsUpdating(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = 
      (p.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.name || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategoryFilter 
      ? p.CategoryId === selectedCategoryFilter 
      : true;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-8 pb-12">
      {/* ─── SECTION 1: ADD PRODUCT FORM ─────────────────────────────────── */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-xs">
        <div className="border-b border-gray-100 pb-4 mb-6">
          <h2 className="text-lg font-bold text-gray-900">Add New Product</h2>
          <p className="text-xs text-gray-500 mt-1">
            Fill in product details, set prices, discount, and choose if it should be displayed in Trending.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Product Name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g. Bridal Maxi Luxury"
              required
            />

            <Input
              label="Display Title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Handcrafted Embroidered Bridal Maxi"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Input
              label="Original Price (Rs.)"
              name="price"
              type="number"
              value={formData.price}
              onChange={handleChange}
              placeholder="e.g. 25000"
              required
            />

            <Input
              label="Discount (%)"
              name="discount"
              type="number"
              value={formData.discount}
              onChange={handleChange}
              placeholder="e.g. 15 (0 for none)"
              required
            />

            <Input
              label="Stock Quantity (Pieces)"
              name="stock"
              type="number"
              min="0"
              value={formData.stock}
              onChange={handleChange}
              placeholder="e.g. 3 (0 = Out of Stock)"
              required
            />

            {/* Category Dropdown */}
            <div>
              <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                Category
              </label>
              <div className="relative">
                <select
                  name="CategoryId"
                  value={formData.CategoryId}
                  onChange={handleChange}
                  required
                  disabled={categoriesLoading}
                  className="w-full appearance-none px-4 py-2.5 pr-10 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#1677ff] focus:ring-2 focus:ring-[#1677ff]/20 text-[#111827] disabled:opacity-60 cursor-pointer"
                >
                  <option value="" disabled>
                    {categoriesLoading ? 'Loading categories…' : '— Select Category —'}
                  </option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-[#111827] mb-1.5">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              placeholder="Enter product description, fabric, and sizing details..."
              className="w-full px-4 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#1677ff] focus:ring-2 focus:ring-[#1677ff]/20 text-[#111827]"
              required
            />
          </div>

          {/* Trending Option Checkbox */}
          <div className="bg-orange-50/60 border border-orange-200 rounded-lg p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Flame className="w-5 h-5 text-orange-600" />
              <div>
                <span className="text-sm font-bold text-gray-900 block">Show in Trending Products</span>
                <span className="text-xs text-gray-500">
                  Featured immediately in the "Trending Now" section on website homepage.
                </span>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                name="isTrending"
                checked={formData.isTrending}
                onChange={handleChange}
                className="w-5 h-5 text-orange-600 rounded-sm focus:ring-orange-500"
              />
            </label>
          </div>

          {/* Product Images (Min 1, Max 10) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-semibold text-[#111827]">
                Product Images (Min 1, Max 10)
              </label>
              <span className="text-xs font-bold text-orange-600">
                {uploadedImages.length} / 10 selected
              </span>
            </div>

            {/* Direct URL input */}
            <div className="mb-3 flex gap-2">
              <input
                type="url"
                placeholder="Paste an image URL directly (e.g. https://...)"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setUploadError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddImageUrl();
                  }
                }}
                className="flex-1 px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#1677ff]"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                disabled={!urlInput.trim() || uploadedImages.length >= 10}
                className="px-4 py-2 text-xs font-bold bg-gray-900 text-white rounded-lg hover:bg-orange-500 disabled:opacity-40 transition-colors cursor-pointer"
              >
                Add URL
              </button>
            </div>

            {/* Uploaded Thumbnails Grid */}
            {uploadedImages.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mb-3">
                {uploadedImages.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="relative aspect-square rounded-lg overflow-hidden border border-[#E5E7EB] bg-[#FAFAFA] group"
                  >
                    <img
                      src={imgUrl}
                      alt={`Product ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImageAt(idx)}
                      className="absolute top-1 right-1 bg-white rounded-full p-1 shadow text-[#6B7280] hover:text-[#DC2626] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Upload Button */}
            {uploadedImages.length < 10 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="w-full h-28 border-2 border-dashed border-[#E5E7EB] rounded-lg flex flex-col items-center justify-center gap-1.5 text-[#6B7280] hover:border-orange-500 hover:text-orange-500 transition-colors cursor-pointer bg-[#FAF9F6] disabled:opacity-60"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
                    <span className="text-xs font-semibold">Uploading images...</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-6 h-6" />
                    <span className="text-xs font-semibold">
                      Click to upload from computer ({10 - uploadedImages.length} remaining)
                    </span>
                    <span className="text-[11px] text-gray-400">PNG, JPG, WEBP · Select 1 to 10 images</span>
                  </>
                )}
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFileChange}
            />

            {uploadError && (
              <p className="mt-2 text-xs text-red-500">{uploadError}</p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isLoading}
            disabled={isUploading || !formData.CategoryId || uploadedImages.length < 1 || !formData.name || !formData.title || !formData.price || formData.discount === '' || !formData.description}
          >
            {isUploading ? 'Uploading image…' : 'Create & Publish Product'}
          </Button>
        </form>
      </div>

      {/* ─── SECTION 2: LIVE PRODUCTS MANAGEMENT TABLE ───────────────────── */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#E5E7EB] flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#111827]">Live Products ({products.length})</h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Edit products, delete items, toggle Trending, and adjust discount percentages.
            </p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="py-1.5 px-3 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Price, Discount & Stock Bulk Editor Panel */}
        {showQuickEditor && filteredProducts.length > 0 && (
          <div className="p-4 bg-orange-50/50 border-b border-orange-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-gray-900">
                  Quick Price, Discount &amp; Stock Editor ({filteredProducts.length} visible)
                </h4>
                <p className="text-[11px] text-gray-500">
                  Edit prices, discount percentages, or stock counts inline and save only modified products.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuickEditor(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveQuickEdits}
                  disabled={isSavingQuickEdits}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {isSavingQuickEdits && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isSavingQuickEdits ? 'Saving...' : 'Save Quick Edits'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto bg-white border border-orange-200/80 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-orange-50/70 border-b border-orange-100 text-[11px] text-gray-600 uppercase">
                  <tr>
                    <th className="px-3.5 py-2">Product</th>
                    <th className="px-3.5 py-2">Price (Rs.)</th>
                    <th className="px-3.5 py-2">Discount (%)</th>
                    <th className="px-3.5 py-2">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredProducts.map((p) => {
                    const draft = quickEdits[p.id] || {
                      price: p.price ?? 0,
                      Discount: p.Discount ?? 0,
                      stock: p.stock ?? 0,
                    };
                    return (
                      <tr key={p.id}>
                        <td className="px-3.5 py-2 font-semibold text-gray-900 truncate max-w-xs">
                          {p.title || p.name}
                        </td>
                        <td className="px-3.5 py-2">
                          <input
                            type="number"
                            min="1"
                            value={draft.price}
                            onChange={(e) => handleQuickFieldChange(p.id, 'price', e.target.value)}
                            className="w-28 px-2.5 py-1 border border-gray-200 rounded-md focus:outline-none focus:border-orange-500"
                          />
                        </td>
                        <td className="px-3.5 py-2">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={draft.Discount}
                            onChange={(e) => handleQuickFieldChange(p.id, 'Discount', e.target.value)}
                            className="w-24 px-2.5 py-1 border border-gray-200 rounded-md focus:outline-none focus:border-orange-500"
                          />
                        </td>
                        <td className="px-3.5 py-2">
                          <input
                            type="number"
                            min="0"
                            value={draft.stock}
                            onChange={(e) => handleQuickFieldChange(p.id, 'stock', e.target.value)}
                            className="w-24 px-2.5 py-1 border border-gray-200 rounded-md focus:outline-none focus:border-orange-500"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Products Table */}
        {productsLoading ? (
          <div className="p-12 flex justify-center text-gray-400">
            <Loader2 className="w-7 h-7 animate-spin" />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500">
            No products found matching your search or filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E5E7EB] text-[#6B7280] uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Price &amp; Discount</th>
                  <th className="px-5 py-3.5">Stock</th>
                  <th className="px-5 py-3.5">Trending Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredProducts.map((p) => {
                  const finalPrice = p.Discount > 0
                    ? p.price - (p.price * (p.Discount / 100))
                    : p.price;

                  return (
                    <tr key={p.id} className="hover:bg-[#FAFAFA] transition-colors">
                      {/* Product Thumbnail & Title */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
                            <img
                              src={p.productImg}
                              alt={p.title || p.name}
                              className="max-w-full max-h-full object-contain"
                            />
                          </div>
                          <div className="min-w-0 max-w-xs">
                            <p className="font-bold text-gray-900 truncate">{p.title || p.name}</p>
                            <p className="text-[11px] text-gray-500 truncate">{p.name}</p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-5 py-3.5">
                        <span className="inline-block px-2.5 py-1 bg-gray-100 text-gray-700 font-medium rounded-md text-[11px]">
                          {p.category?.name || 'Uncategorized'}
                        </span>
                      </td>

                      {/* Price & Discount */}
                      <td className="px-5 py-3.5">
                        <div className="space-y-0.5">
                          <span className="font-bold text-gray-900">
                            Rs. {Math.round(finalPrice).toLocaleString()}
                          </span>
                          {p.Discount > 0 ? (
                            <div className="flex items-center gap-1.5 text-[11px]">
                              <span className="text-gray-400 line-through">Rs. {p.price}</span>
                              <span className="font-bold text-red-600 bg-red-50 px-1.5 rounded-sm">
                                -{p.Discount}%
                              </span>
                            </div>
                          ) : (
                            <span className="block text-[11px] text-gray-400">No discount</span>
                          )}
                        </div>
                      </td>

                      {/* Stock Status */}
                      <td className="px-5 py-3.5">
                        {Number(p.stock ?? 0) <= 0 ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-gray-900 text-white">
                            Out of Stock (0)
                          </span>
                        ) : Number(p.stock) <= 3 ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
                            Low: {p.stock} left
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {p.stock} pcs
                          </span>
                        )}
                      </td>

                      {/* Trending Toggle Button */}
                      <td className="px-5 py-3.5">
                        <button
                          onClick={() => handleToggleTrending(p)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                            p.isTrending
                              ? 'bg-orange-100 text-orange-700 hover:bg-orange-200 border border-orange-200'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
                          }`}
                          title="Click to toggle Trending on homepage"
                        >
                          <Flame className={`w-3.5 h-3.5 ${p.isTrending ? 'fill-orange-500 text-orange-500' : 'text-gray-400'}`} />
                          {p.isTrending ? 'Trending' : 'Not Trending'}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDuplicateProduct(p)}
                            className="px-2 py-1 text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md transition-colors cursor-pointer"
                            title="Duplicate product for another color or price"
                          >
                            Duplicate
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                            title="Edit Product"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          {deleteConfirmId === p.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleDeleteProduct(p.id)}
                                className="px-2 py-1 text-[11px] bg-red-600 text-white font-bold rounded-md hover:bg-red-700"
                              >
                                Delete
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(null)}
                                className="px-2 py-1 text-[11px] bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteConfirmId(p.id)}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                              title="Delete Product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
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

      {/* ─── EDIT PRODUCT MODAL ─────────────────────────────────────────── */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-gray-900">Edit Product</h3>
              <button
                onClick={() => setEditingProduct(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Product Title</label>
                <input
                  type="text"
                  value={editFormData.title}
                  onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Product Name</label>
                <input
                  type="text"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Price (Rs.)</label>
                  <input
                    type="number"
                    value={editFormData.price}
                    onChange={(e) => setEditFormData({ ...editFormData, price: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Discount (%)</label>
                  <input
                    type="number"
                    value={editFormData.Discount}
                    onChange={(e) => setEditFormData({ ...editFormData, Discount: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Stock (pcs)</label>
                  <input
                    type="number"
                    min="0"
                    value={editFormData.stock ?? 0}
                    onChange={(e) => setEditFormData({ ...editFormData, stock: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Category</label>
                <select
                  value={editFormData.CategoryId}
                  onChange={(e) => setEditFormData({ ...editFormData, CategoryId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500 cursor-pointer"
                  required
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Image URL</label>
                <input
                  type="url"
                  value={editFormData.productImg}
                  onChange={(e) => setEditFormData({ ...editFormData, productImg: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              {/* Trending toggle */}
              <label className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={editFormData.isTrending}
                  onChange={(e) => setEditFormData({ ...editFormData, isTrending: e.target.checked })}
                  className="w-4 h-4 text-orange-600 rounded-sm"
                />
                <span className="font-bold text-gray-900">Mark as Trending on Homepage</span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateProductsPage;
