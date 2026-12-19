import React, { useState, useRef, useEffect } from 'react';
import { X, ImageIcon, Upload, Pencil, Trash2, Loader2 } from 'lucide-react';
import Input from '../../Components/Input';
import Button from '../../Components/Button';
import axios from 'axios';
import { API_BASE, invalidateClientCache } from '../../utils/apiClient';
import { compressImageToDataUrl } from '../../utils/imageOptimizer';
import { toast } from 'sonner';

const BACKEND_URL = API_BASE;

const CreateCategoryPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadedUrl, setUploadedUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  // Categories list
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // Edit modal
  const [editingCategory, setEditingCategory] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [editImagePreview, setEditImagePreview] = useState(null);
  const [isEditUploading, setIsEditUploading] = useState(false);
  const [editUploadError, setEditUploadError] = useState('');
  const editFileInputRef = useRef(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const fetchCategories = async () => {
    setCategoriesLoading(true);
    try {
      const res = await axios.get(`${BACKEND_URL}/categories`, { withCredentials: true });
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setCategories(list);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load categories');
    } finally {
      setCategoriesLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    axios
      .get(`${BACKEND_URL}/categories`, { withCredentials: true })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        setCategories(list);
      })
      .catch((err) => {
        if (!active) return;
        console.error(err);
        toast.error('Failed to load categories');
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file.');
      return;
    }

    setUploadError('');
    setImagePreview(URL.createObjectURL(file));
    setUploadedUrl('');

    setIsUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, { maxDimension: 1200, quality: 0.82 });

      const res = await axios.post(
        `${BACKEND_URL}/upload-image`,
        { dataUrl, fileName: file.name },
        { withCredentials: true, timeout: 30000 }
      );

      if (!res.data?.success || !res.data?.url) throw new Error('Upload failed');
      setUploadedUrl(res.data.url);
    } catch (err) {
      setUploadError(
        err.code === 'ECONNABORTED'
          ? 'Image upload timed out. Please try a smaller image.'
          : err.response?.data?.message || 'Image upload failed. You can paste an image URL directly instead.'
      );
      setImagePreview(null);
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const removeImage = () => {
    setImagePreview(null);
    setUploadedUrl('');
    setUploadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!uploadedUrl) {
      setUploadError('Please upload an image or paste an image URL.');
      return;
    }

    setIsLoading(true);
    try {
      const payload = { ...formData, categoryImg: uploadedUrl };
      await axios.post(`${BACKEND_URL}/createCategories`, payload, {
        withCredentials: true,
        timeout: 30000,
      });
      toast.success('Category Created Successfully');
      invalidateClientCache('/storefront/home', '/categories');
      setFormData({ name: '', description: '' });
      removeImage();
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to Create Category');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  // Delete category
  const handleDeleteCategory = async (id) => {
    try {
      await axios.delete(`${BACKEND_URL}/categories/${id}`, { withCredentials: true });
      toast.success('Category deleted successfully');
      invalidateClientCache('/storefront/home', '/categories');
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setDeleteConfirmId(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete category');
    }
  };

  // Edit category
  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setEditFormData({
      name: cat.name || '',
      description: cat.description || '',
      CategoryImg: cat.CategoryImg || '',
    });
    setEditImagePreview(cat.CategoryImg || null);
    setEditUploadError('');
    setIsEditUploading(false);
    if (editFileInputRef.current) editFileInputRef.current.value = '';
  };

  const closeEditModal = () => {
    setEditingCategory(null);
    setEditImagePreview(null);
    setEditUploadError('');
    setIsEditUploading(false);
    if (editFileInputRef.current) editFileInputRef.current.value = '';
  };

  const handleEditFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setEditUploadError('Please select a valid image file.');
      if (e.target) e.target.value = '';
      return;
    }

    const previousImg = editFormData.CategoryImg || null;
    setEditUploadError('');
    setEditImagePreview(URL.createObjectURL(file));
    setIsEditUploading(true);

    try {
      const dataUrl = await compressImageToDataUrl(file, { maxDimension: 1200, quality: 0.82 });

      const res = await axios.post(
        `${BACKEND_URL}/upload-image`,
        { dataUrl, fileName: file.name },
        { withCredentials: true, timeout: 30000 }
      );

      if (!res.data?.success || !res.data?.url) throw new Error('Upload failed');
      setEditFormData((prev) => ({ ...prev, CategoryImg: res.data.url }));
      setEditImagePreview(res.data.url);
      toast.success('Category image uploaded!');
    } catch (err) {
      setEditUploadError(
        err.code === 'ECONNABORTED'
          ? 'Image upload timed out. Please try a smaller image.'
          : err.response?.data?.message || 'Image upload failed. You can paste an image URL directly instead.'
      );
      setEditImagePreview(previousImg);
    } finally {
      setIsEditUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const removeEditImage = () => {
    setEditImagePreview(null);
    setEditFormData((prev) => ({ ...prev, CategoryImg: '' }));
    setEditUploadError('');
    if (editFileInputRef.current) editFileInputRef.current.value = '';
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (isEditUploading) return;
    if (!editFormData.CategoryImg) {
      setEditUploadError('Please upload an image or paste an image URL.');
      return;
    }

    setIsUpdating(true);
    try {
      const res = await axios.put(`${BACKEND_URL}/categories/${editingCategory.id}`, editFormData, {
        withCredentials: true,
      });
      toast.success('Category updated successfully!');
      invalidateClientCache('/storefront/home', '/categories');
      setCategories((prev) =>
        prev.map((c) => (c.id === editingCategory.id ? res.data.data : c))
      );
      closeEditModal();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update category');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* ─── CREATE CATEGORY FORM ─────────────────────────────────────────── */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-xs max-w-xl">
        <div className="border-b border-gray-100 pb-3 mb-5">
          <h2 className="text-lg font-bold text-gray-900">Add New Category</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Create categories for Bridal Wear, Undergarments, Party Wear, etc.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Category Name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Bridal &amp; Party Wear"
            required
          />

          <div>
            <label className="block text-sm font-semibold text-[#111827] mb-1.5">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              placeholder="Short category description..."
              className="w-full px-4 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#1677ff] focus:ring-2 focus:ring-[#1677ff]/20 text-[#111827]"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#111827] mb-1.5">
              Category Image
            </label>

            {imagePreview ? (
              <div className="relative w-full h-36 rounded-lg overflow-hidden border border-[#E5E7EB] bg-[#FAFAFA] mb-2">
                <img
                  src={imagePreview}
                  alt="Category preview"
                  className="w-full h-full object-contain"
                />

                {isUploading && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 text-white animate-spin" />
                    <span className="text-white text-xs font-semibold">Uploading…</span>
                  </div>
                )}

                <div className="absolute top-2 right-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="bg-white rounded-full px-2.5 py-1 shadow-md text-[11px] font-semibold text-[#111827] hover:text-[#1677ff] flex items-center gap-1 disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Change Picture
                  </button>
                  <button
                    type="button"
                    onClick={removeImage}
                    className="bg-white rounded-full p-1.5 shadow-md text-[#6B7280] hover:text-[#DC2626]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-28 mb-2 border-2 border-dashed border-[#E5E7EB] rounded-lg flex flex-col items-center justify-center gap-1 text-[#6B7280] hover:border-[#1677ff] hover:text-[#1677ff] transition-colors cursor-pointer bg-[#FAF9F6]"
              >
                <ImageIcon className="w-5 h-5" />
                <span className="text-xs font-semibold">Click to upload category banner</span>
              </button>
            )}

            {/* Direct URL input */}
            <div>
              <input
                type="url"
                placeholder="Or paste an image URL (https://...)"
                value={uploadedUrl}
                onChange={(e) => {
                  setUploadedUrl(e.target.value);
                  setImagePreview(e.target.value);
                  setUploadError('');
                }}
                className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#1677ff]"
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            {uploadError && (
              <p className="mt-1 text-xs text-red-500">{uploadError}</p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isLoading}
            disabled={isUploading || !formData.name || !formData.description || !uploadedUrl}
          >
            {isUploading ? 'Uploading image…' : 'Create Category'}
          </Button>
        </form>
      </div>

      {/* ─── LIVE CATEGORIES TABLE ────────────────────────────────────────── */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#111827]">Active Categories ({categories.length})</h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Manage existing product categories, edit descriptions, or remove categories.
            </p>
          </div>
        </div>

        {categoriesLoading ? (
          <div className="p-10 flex justify-center text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : categories.length === 0 ? (
          <div className="p-10 text-center text-xs text-gray-500">
            No categories created yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E5E7EB] text-[#6B7280] uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Description</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {categories.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
                          <img
                            src={c.CategoryImg}
                            alt={c.name}
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <span className="font-bold text-gray-900">{c.name}</span>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 text-gray-600 max-w-sm truncate">
                      {c.description}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(c)}
                          className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition-colors"
                          title="Edit Category"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        {deleteConfirmId === c.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDeleteCategory(c.id)}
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
                            onClick={() => setDeleteConfirmId(c.id)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                            title="Delete Category"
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

      {/* ─── EDIT CATEGORY MODAL ─────────────────────────────────────────── */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-gray-900">Edit Category</h3>
              <button onClick={closeEditModal} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Category Name</label>
                <input
                  type="text"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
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

              <div>
                <label className="block font-semibold mb-1.5">Category Image</label>

                {editImagePreview ? (
                  <div className="relative w-full h-36 rounded-lg overflow-hidden border border-[#E5E7EB] bg-[#FAFAFA] mb-2">
                    <img
                      src={editImagePreview}
                      alt="Category preview"
                      className="w-full h-full object-contain"
                    />

                    {isEditUploading && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 text-white animate-spin" />
                        <span className="text-white text-xs font-semibold">Uploading…</span>
                      </div>
                    )}

                    <div className="absolute top-2 right-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => editFileInputRef.current?.click()}
                        disabled={isEditUploading}
                        className="bg-white rounded-full px-2.5 py-1 shadow-md text-[11px] font-semibold text-[#111827] hover:text-[#1677ff] flex items-center gap-1 disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Change Picture
                      </button>
                      <button
                        type="button"
                        onClick={removeEditImage}
                        disabled={isEditUploading}
                        className="bg-white rounded-full p-1.5 shadow-md text-[#6B7280] hover:text-[#DC2626] disabled:opacity-50"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => editFileInputRef.current?.click()}
                    disabled={isEditUploading}
                    className="w-full h-28 mb-2 border-2 border-dashed border-[#E5E7EB] rounded-lg flex flex-col items-center justify-center gap-1 text-[#6B7280] hover:border-[#1677ff] hover:text-[#1677ff] transition-colors cursor-pointer bg-[#FAF9F6] disabled:opacity-50"
                  >
                    <Upload className="w-5 h-5" />
                    <span className="text-xs font-semibold">Click to upload category image — WebP/JPG/PNG</span>
                  </button>
                )}

                <input
                  ref={editFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleEditFileChange}
                />

                <input
                  type="url"
                  placeholder="Or paste an image URL (https://...)"
                  value={editFormData.CategoryImg || ''}
                  onChange={(e) => {
                    const url = e.target.value;
                    setEditFormData((prev) => ({ ...prev, CategoryImg: url }));
                    setEditImagePreview(url || null);
                    setEditUploadError('');
                  }}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-500"
                />

                {editUploadError && (
                  <p className="mt-1 text-xs text-red-500">{editUploadError}</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating || isEditUploading || !editFormData.CategoryImg}
                  className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {isEditUploading ? 'Uploading image...' : isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateCategoryPage;
