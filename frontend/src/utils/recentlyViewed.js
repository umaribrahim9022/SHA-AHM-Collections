const STORAGE_KEY = 'shaahm_recently_viewed';
const MAX_RECENT_ITEMS = 12;

export const getRecentlyViewed = () => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const addRecentlyViewed = (product) => {
  if (typeof window === 'undefined' || !product) return [];
  const id = product.id || product._id;
  if (!id) return getRecentlyViewed();

  const snapshot = {
    id,
    title: product.title || product.name || 'Designer Dress',
    name: product.name || product.title || 'Designer Dress',
    price: Number(product.price) || 0,
    finalPrice: product.finalPrice ? Number(product.finalPrice) : undefined,
    oldPrice: product.oldPrice ? Number(product.oldPrice) : undefined,
    Discount: Number(product.Discount) || 0,
    badge: product.badge || null,
    productImg: product.productImg || '',
    CategoryId: product.CategoryId || product.category?.id || null,
    category: product.category || null,
    description: product.description || '',
    stock: product.stock,
    images: product.images || null,
    sizePricing: product.sizePricing || null,
    sizeChartImg: product.sizeChartImg || null,
    instructions: product.instructions || null,
    viewedAt: Date.now(),
  };

  try {
    const existing = getRecentlyViewed().filter((item) => (item.id || item._id) !== id);
    const updated = [snapshot, ...existing].slice(0, MAX_RECENT_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
};

export const clearRecentlyViewed = () => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
};
