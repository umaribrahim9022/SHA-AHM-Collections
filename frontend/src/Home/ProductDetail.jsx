import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { cachedGet, freshGet, API_BASE } from '../utils/apiClient';
import { optimizeImageUrl } from '../utils/imageOptimizer';
import { trackViewContent, trackAddToCart } from '../utils/analytics';
import { addRecentlyViewed, getRecentlyViewed } from '../utils/recentlyViewed';
import {
  ShoppingBag,
  Heart,
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  Plus,
  Minus,
  ArrowLeft,
  Tag,
  Loader2,
  MessageCircle,
  Share2,
  Sparkles,
  Ruler,
  X,
  Check,
  History,
  Layers,
  Bell,
  Mail,
  AlertTriangle,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { toast } from 'sonner';
import { addToCart, toggleWishlist } from '../Slice/CartSlice';
import {
  UNDERGARMENT_SIZES,
  CLOTHING_SIZES,
  SILICON_SIZE_TIERS,
  UNDERGARMENT_SIZE_CHART_ROWS,
  CLOTHING_SIZE_CHART_ROWS,
  SILICON_SIZE_CHART_ROWS,
  DEFAULT_CARE_INSTRUCTIONS,
  isUndergarmentCategory,
  isSiliconCategory,
  hasCustomSizePricing as checkCustomSizePricing,
  hasPerSizeStock as checkPerSizeStock,
  parseInstructionsAndChart,
} from '../utils/sizeOptions';
import Navbar from './NavBar';
import Footer from './Footer';
import CartDrawer from './Cartdrawer';
import ProductCard from './ProductsCrad';

const COMPLEMENTARY_KEYWORDS = [
  'dupatta',
  'shawl',
  'trouser',
  'gharara',
  'sharara',
  'lehenga',
  'lehnga',
  'inner',
  'slip',
  'veil',
  'organza',
  'embroid',
  'bridal',
];

const setMetaTag = (attr, key, content) => {
  if (typeof document === 'undefined' || !content) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', String(content));
};

const computeFinalUnitPrice = (item) => {
  if (!item) return 0;
  if (item.finalPrice) return Number(item.finalPrice);
  const disc = Number(item.Discount) || 0;
  const base = Number(item.price) || 0;
  return disc > 0 ? Math.round(base * (1 - disc / 100)) : base;
};

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);

  const requireLogin = (actionLabel = 'continue') => {
    if (!isAuthenticated) {
      toast.error(`Please login first to ${actionLabel}.`);
      navigate('/login');
      return false;
    }
    return true;
  };

  // Recover product passed from router state if available
  const initialProduct = location.state?.product || null;

  const [product, setProduct] = useState(initialProduct);
  const [selectedImage, setSelectedImage] = useState(null);
  const [isLoading, setIsLoading] = useState(!initialProduct);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Recommendations & Recently Viewed state
  const [completeLookItems, setCompleteLookItems] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  // Size Selection & Size Guide State
  const [selectedSize, setSelectedSize] = useState('');
  const [isSizeChartOpen, setIsSizeChartOpen] = useState(false);

  // Back-in-Stock Alert State
  const [isNotifyOpen, setIsNotifyOpen] = useState(Boolean(location.state?.openNotify));
  const [notifyChannel, setNotifyChannel] = useState('email');
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyWhatsapp, setNotifyWhatsapp] = useState('');
  const [notifySubmitting, setNotifySubmitting] = useState(false);
  const [notifySubscribed, setNotifySubscribed] = useState(false);

  // Redux Wishlist State Check
  const authUser = useSelector((state) => state.auth?.user);
  const wishlistItems = useSelector((state) => state.cart?.wishlistItems) || [];
  const activeProductId = product?.id || product?._id || id;
  const isWishlisted = wishlistItems.some((item) => (item.id || item._id) === activeProductId);
  const stockCount = typeof product?.stock === 'number' ? product.stock : Number(product?.stock ?? 100);

  // Resolve sizes, stock, and pricing metadata early for handlers & rendering
  const categoryName = product?.category?.name || product?.categoryName || '';
  const productTitleStr = product?.title || product?.name || '';
  const isSiliconProduct = Boolean(product) && isSiliconCategory(categoryName, productTitleStr);
  const isUndergarmentProduct = Boolean(product) && !isSiliconProduct && isUndergarmentCategory(categoryName, productTitleStr);
  const savedSizeEntries = Array.isArray(product?.sizePricing) ? product.sizePricing : [];
  const hasCustomSizePricing = checkCustomSizePricing(savedSizeEntries);
  const hasSizeStock = checkPerSizeStock(savedSizeEntries);

  const resolvedSizes = (() => {
    if (!product) return [];
    if (savedSizeEntries.length > 0) {
      return savedSizeEntries.map((tier) => {
        const orig = Number(tier?.originalPrice) || 0;
        const fin = Number(tier?.finalPrice) || orig;
        const offPct = orig > fin && orig > 0 ? Math.round(((orig - fin) / orig) * 100) : 0;
        const parsedStock =
          tier?.stock !== undefined && tier?.stock !== null && tier?.stock !== ''
            ? Math.max(0, Math.floor(Number(tier.stock) || 0))
            : null;
        return {
          code: String(tier?.code || tier?.label || '').trim(),
          label: String(tier?.label || tier?.code || '').trim(),
          hint: tier?.hint || '',
          stock: parsedStock,
          originalPrice: orig,
          finalPrice: fin,
          discountBadge: offPct > 0 ? `${offPct}% OFF` : null,
        };
      });
    }
    if (isSiliconProduct) {
      return SILICON_SIZE_TIERS.map((tier) => {
        const offPct =
          tier.originalPrice > tier.finalPrice
            ? Math.round(((tier.originalPrice - tier.finalPrice) / tier.originalPrice) * 100)
            : 0;
        return {
          ...tier,
          stock: null,
          discountBadge: offPct > 0 ? `${offPct}% OFF` : null,
        };
      });
    }
    if (isUndergarmentProduct) {
      return UNDERGARMENT_SIZES.map((s) => ({
        ...s,
        stock: null,
        originalPrice: 0,
        finalPrice: 0,
        discountBadge: null,
      }));
    }
    return CLOTHING_SIZES.map((s) => ({
      ...s,
      stock: null,
      originalPrice: 0,
      finalPrice: 0,
      discountBadge: null,
    }));
  })();

  const isSizeAvailable = (sz) => {
    if (!sz) return false;
    return sz.stock === null || sz.stock === undefined ? stockCount > 0 : Number(sz.stock) > 0;
  };

  const activeSizeObj = (() => {
    if (resolvedSizes.length === 0) return null;
    const matched = resolvedSizes.find(
      (s) => s.code.toLowerCase() === String(selectedSize || '').toLowerCase()
    );
    if (matched && isSizeAvailable(matched)) return matched;
    const firstAvailable = resolvedSizes.find(isSizeAvailable);
    return firstAvailable || matched || resolvedSizes[0];
  })();

  const activeSizeStock =
    activeSizeObj && activeSizeObj.stock !== null && activeSizeObj.stock !== undefined
      ? Number(activeSizeObj.stock)
      : stockCount;

  const allSizesOutOfStock = hasSizeStock
    ? resolvedSizes.length > 0 && resolvedSizes.every((s) => Number(s.stock ?? 0) <= 0)
    : stockCount <= 0;

  const isOutOfStock = Boolean(product) && (stockCount <= 0 || allSizesOutOfStock);
  const isLowStock = Boolean(product) && !isOutOfStock && activeSizeStock > 0 && activeSizeStock <= 3;

  // Render-time sync when authUser or route id changes (avoids cascading effect renders)
  const [prevAuthKey, setPrevAuthKey] = useState(`${authUser?.email || ''}:${authUser?.phone || ''}`);
  const currentAuthKey = `${authUser?.email || ''}:${authUser?.phone || ''}`;
  if (currentAuthKey !== prevAuthKey) {
    setPrevAuthKey(currentAuthKey);
    if (authUser?.email && !notifyEmail) setNotifyEmail(authUser.email);
    if (authUser?.phone && !notifyWhatsapp) setNotifyWhatsapp(authUser.phone);
  }

  const [prevNavKey, setPrevNavKey] = useState(`${id}:${location.key || ''}`);
  const currentNavKey = `${id}:${location.key || ''}`;
  if (currentNavKey !== prevNavKey) {
    setPrevNavKey(currentNavKey);
    setSelectedImage(null);
    setQuantity(1);
    setError(null);
    setNotifySubscribed(false);
    setIsNotifyOpen(Boolean(location.state?.openNotify));
    if (location.state?.product && (location.state.product.id || location.state.product._id) === id) {
      setProduct(location.state.product);
      setIsLoading(false);
    } else if ((product?.id || product?._id) !== id) {
      setProduct(null);
      setIsLoading(true);
    }
  }

  const hasFallbackForId = Boolean(
    location.state?.product && (location.state.product.id || location.state.product._id) === id
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  // Always revalidate the latest product from the backend (even when opened via card state)
  useEffect(() => {
    if (!id) return;
    let active = true;

    freshGet(`/product/${id}`, 60_000)
      .then((data) => {
        if (!active) return;
        if (data && data.success && data.data) {
          setProduct(data.data);
        } else if (!hasFallbackForId) {
          setError('Product not found.');
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error('Failed to fetch product detail:', err);
        if (!hasFallbackForId) {
          setError(err.response?.data?.message || 'Failed to load product details');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, hasFallbackForId]);

  useEffect(() => {
    let active = true;

    if (product?.title || product?.name) {
      const prodTitle = product.title || product.name;
      const unitPrice = computeFinalUnitPrice(product);
      const ogTitle = `${prodTitle} — Rs. ${Number(unitPrice).toLocaleString()} | ShaAhm Collections`;
      const prodDesc = (product.description || 'Shop designer dresses at ShaAhm Collections.').slice(0, 160);
      const prodImg = product.productImg || `${window.location.origin}/logo.webp`;
      document.title = ogTitle;
      setMetaTag('name', 'description', prodDesc);
      setMetaTag('property', 'og:type', 'product');
      setMetaTag('property', 'og:title', ogTitle);
      setMetaTag('property', 'og:description', prodDesc);
      setMetaTag('property', 'og:image', prodImg);
      setMetaTag('property', 'og:url', window.location.href);
      setMetaTag('name', 'twitter:title', ogTitle);
      setMetaTag('name', 'twitter:description', prodDesc);
      setMetaTag('name', 'twitter:image', prodImg);
      setMetaTag('name', 'twitter:card', 'summary_large_image');
      trackViewContent(product);

      // Save current product into Recently Viewed and load other viewed dresses
      const updatedRecent = addRecentlyViewed(product);
      const currentId = product.id || product._id || id;
      Promise.resolve().then(() => {
        if (active) {
          setRecentlyViewed(updatedRecent.filter((item) => (item.id || item._id) !== currentId).slice(0, 8));
        }
      });
    } else if (id) {
      const recentList = getRecentlyViewed().filter((item) => (item.id || item._id) !== id).slice(0, 8);
      Promise.resolve().then(() => {
        if (active) setRecentlyViewed(recentList);
      });
    }

    return () => {
      active = false;
    };
  }, [id, product]);

  // Close Size Chart modal on Escape
  useEffect(() => {
    if (!isSizeChartOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsSizeChartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSizeChartOpen]);

  // Fetch "Complete the Look" (matching dupatta/trouser/complementary pieces) & "You May Also Like"
  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    const currentId = product.id || product._id || id;
    const catId = product.CategoryId || product.category?.id;

    Promise.all([
      catId ? cachedGet(`/categories/${catId}/products`, 60_000).catch(() => null) : Promise.resolve(null),
      cachedGet('/guest/products', 60_000).catch(() => null),
    ]).then(([catRes, allRes]) => {
      if (cancelled) return;

      const sameCatList = (catRes?.products || catRes?.data || []).filter(
        (p) => (p.id || p._id) !== currentId
      );
      const catalogList = (allRes?.data || allRes?.products || []).filter(
        (p) => (p.id || p._id) !== currentId
      );

      // Score products for "Complete the Look" (matching dupatta, trouser, shawl, embroidery, or complementary category)
      const scored = catalogList
        .map((candidate) => {
          const text = `${candidate.title || ''} ${candidate.name || ''} ${candidate.description || ''} ${
            candidate.category?.name || ''
          }`.toLowerCase();
          let score = 0;
          for (const kw of COMPLEMENTARY_KEYWORDS) {
            if (text.includes(kw)) score += 2;
          }
          // Prefer complementary pieces from different categories or matching dupatta/trouser items
          if (catId && candidate.CategoryId !== catId) score += 1;
          if (
            text.includes('dupatta') ||
            text.includes('trouser') ||
            text.includes('shawl') ||
            text.includes('gharara') ||
            text.includes('sharara')
          ) {
            score += 4;
          }
          return { candidate, score };
        })
        .sort((a, b) => b.score - a.score);

      const lookPicks = scored.slice(0, 3).map((s) => s.candidate);
      setCompleteLookItems(lookPicks);

      const lookIds = new Set(lookPicks.map((p) => p.id || p._id));
      const similar = sameCatList.filter((p) => !lookIds.has(p.id || p._id));
      const finalRelated =
        similar.length >= 4
          ? similar.slice(0, 4)
          : [
              ...similar,
              ...catalogList.filter(
                (p) => !lookIds.has(p.id || p._id) && !similar.some((s) => (s.id || s._id) === (p.id || p._id))
              ),
            ].slice(0, 4);

      setRelatedProducts(finalRelated);
    });

    return () => {
      cancelled = true;
    };
  }, [product, id]);

  const handleQuantityChange = (type) => {
    if (type === 'increase') {
      if (activeSizeStock > 0 && quantity >= activeSizeStock) {
        const sizeNote = activeSizeObj?.label ? ` in size ${activeSizeObj.label}` : '';
        toast.info(`Only ${activeSizeStock} piece${activeSizeStock === 1 ? '' : 's'} available${sizeNote}.`);
        return;
      }
      setQuantity((prev) => prev + 1);
    } else if (type === 'decrease' && quantity > 1) {
      setQuantity((prev) => prev - 1);
    }
  };

  const handleSelectSize = (szObj) => {
    if (!szObj || !isSizeAvailable(szObj)) {
      toast.error(`Size ${szObj?.label || ''} is currently out of stock.`);
      return;
    }
    setSelectedSize(szObj.code);
    const szMax =
      szObj.stock !== null && szObj.stock !== undefined ? Number(szObj.stock) : stockCount;
    if (szMax > 0 && quantity > szMax) {
      setQuantity(szMax);
    }
  };

  const handleStockAlertSubmit = async (e) => {
    e.preventDefault();
    if (notifyChannel === 'email' && !notifyEmail.trim()) {
      toast.error('Please enter your email address.');
      return;
    }
    if (notifyChannel === 'whatsapp' && !notifyWhatsapp.trim()) {
      toast.error('Please enter your WhatsApp number.');
      return;
    }

    setNotifySubmitting(true);
    try {
      const payload = {
        channel: notifyChannel,
        email: notifyChannel === 'email' ? notifyEmail.trim() : '',
        whatsapp: notifyChannel === 'whatsapp' ? notifyWhatsapp.trim() : '',
      };
      const res = await axios.post(`${API_BASE}/products/${activeProductId}/stock-alert`, payload);
      setNotifySubscribed(true);
      toast.success(res.data?.message || 'You will be notified as soon as this dress is back in stock!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to subscribe for restock alert.');
    } finally {
      setNotifySubmitting(false);
    }
  };

  // --- UNIFIED PRICING LOGIC ---
  let displayPrice = 0;
  let originalPrice = null;
  let discountBadge = null;
  let resolvedSizeChartImg = '/products/silicon-size-chart.webp';
  const { careText: parsedCareText, chartRows: parsedChartRows } = parseInstructionsAndChart(
    product?.instructions || ''
  );
  const resolvedSiliconChartRows =
    parsedChartRows && parsedChartRows.length > 0
      ? parsedChartRows
      : SILICON_SIZE_CHART_ROWS;
  let resolvedCareLines = isSiliconProduct
    ? DEFAULT_CARE_INSTRUCTIONS.split(/\r?\n/).filter(Boolean)
    : [];

  if (product) {
    if (product.sizeChartImg) {
      resolvedSizeChartImg = product.sizeChartImg;
    }

    if (parsedCareText && parsedCareText.trim()) {
      resolvedCareLines = parsedCareText
        .split(/\r?\n/)
        .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
        .filter(Boolean);
    }

    const baseUnitPrice = computeFinalUnitPrice(product);

    if (hasCustomSizePricing) {
      const pricedTier = activeSizeObj || resolvedSizes[0];
      const tierFinal =
        Number(pricedTier?.finalPrice) > 0
          ? Number(pricedTier.finalPrice)
          : baseUnitPrice;
      displayPrice = Number(tierFinal || 0).toFixed(2);
      originalPrice =
        pricedTier && pricedTier.originalPrice > tierFinal
          ? pricedTier.originalPrice
          : null;
      discountBadge = pricedTier?.discountBadge || null;
    } else {
      const discountPercent = product.Discount
        ? Number(product.Discount)
        : product.badge
        ? parseFloat(product.badge)
        : 0;

      if (product.finalPrice) {
        displayPrice = Number(product.finalPrice).toFixed(2);
        originalPrice = product.oldPrice || product.price;
      } else if (discountPercent > 0) {
        originalPrice = product.price;
        displayPrice = (product.price * (1 - discountPercent / 100)).toFixed(2);
      } else {
        displayPrice = Number(product.price).toFixed(2);
        originalPrice = product.oldPrice || null;
      }

      discountBadge = product.badge || (discountPercent > 0 ? `${discountPercent}% OFF` : null);
    }
  }

  const findMatchingSizeForChartRow = (row) => {
    const rawSize = String(row?.size || '').trim().toLowerCase();
    const rawGroup = String(row?.group || '').trim().toLowerCase();
    if (rawSize) {
      const exactSize = resolvedSizes.find((s) => {
        const c = String(s.code || '').trim().toLowerCase();
        const l = String(s.label || '').trim().toLowerCase();
        return (
          c === rawSize ||
          l === rawSize ||
          c === `size ${rawSize}` ||
          l === `size ${rawSize}`
        );
      });
      if (exactSize) return exactSize;
    }
    if (rawGroup) {
      const groupMatch = resolvedSizes.find((s) => {
        const c = String(s.code || '').trim().toLowerCase();
        const l = String(s.label || '').trim().toLowerCase();
        return c === rawGroup || l === rawGroup;
      });
      if (groupMatch) return groupMatch;
    }
    return null;
  };

  // Build clean variant label stored on cart item & orderItem.variant
  const getSelectedVariantLabel = () => {
    const label = activeSizeObj?.label || selectedSize || 'Free Size';
    return `Size: ${label}`;
  };

  const handleAddToCart = () => {
    if (!product || isOutOfStock || !requireLogin('add products to your cart')) return false;
    if (!activeSizeObj || activeSizeStock <= 0) {
      toast.error('Selected size is currently out of stock. Please pick an available size.');
      return false;
    }
    const safeQty = activeSizeStock > 0 ? Math.min(quantity, activeSizeStock) : quantity;
    const variantLabel = getSelectedVariantLabel();
    dispatch(
      addToCart({
        id: product.id || product._id,
        title: product.title || product.name,
        price: Number(displayPrice),
        productImg: product.productImg,
        variant: variantLabel,
        quantity: safeQty,
      })
    );
    trackAddToCart({ ...product, finalPrice: Number(displayPrice) }, safeQty);
    toast.success(`Added to cart (${variantLabel})!`);
    return true;
  };

  const handleAddMatchingItem = (item) => {
    if (!item || !requireLogin('add matching items to your cart')) return;
    const unitPrice = computeFinalUnitPrice(item);
    dispatch(
      addToCart({
        id: item.id || item._id,
        title: item.title || item.name,
        price: unitPrice,
        productImg: item.productImg,
        variant: 'Free Size',
        quantity: 1,
      })
    );
    trackAddToCart({ ...item, finalPrice: unitPrice }, 1);
    toast.success(`Added "${item.title || item.name}" to your bag!`);
  };

  const handleAddCompleteLookBundle = () => {
    if (!product || !requireLogin('add the complete look to your cart')) return;
    if (!handleAddToCart()) return;
    for (const item of completeLookItems) {
      const unitPrice = computeFinalUnitPrice(item);
      dispatch(
        addToCart({
          id: item.id || item._id,
          title: item.title || item.name,
          price: unitPrice,
          productImg: item.productImg,
          variant: 'Free Size',
          quantity: 1,
        })
      );
    }
    toast.success(`Complete Look (${1 + completeLookItems.length} pieces) added to bag!`);
    setIsCartOpen(true);
  };

  const handleBuyNow = () => {
    if (!handleAddToCart()) return;
    setIsCartOpen(true);
  };

  const handleWishlistToggle = () => {
    if (!product || !requireLogin('add products to your favorites')) return;
    dispatch(
      toggleWishlist({
        id: product.id || product._id,
        title: product.title || product.name,
        price: Number(displayPrice),
        productImg: product.productImg,
      })
    );
  };

  // 1. Loading State
  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
          <p className="text-sm font-semibold text-gray-500">Loading product details...</p>
        </div>
        <Footer />
      </div>
    );
  }

  // 2. Error / Not Found State
  if (error || !product) {
    return (
      <div className="min-h-screen bg-white flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-4">
          <h2 className="text-2xl font-bold text-gray-900">Product Not Found</h2>
          <p className="text-sm text-gray-500 max-w-md">
            {error || 'The product you are looking for might have been removed or is temporarily unavailable.'}
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2.5 bg-black text-white text-xs font-bold rounded-xl hover:bg-gray-800 transition-colors"
          >
            Back to Home Page
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const activeVariantText = getSelectedVariantLabel();
  const completeLookTotal =
    Number(displayPrice) +
    completeLookItems.reduce((sum, item) => sum + computeFinalUnitPrice(item), 0);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-gray-900 font-sans antialiased flex flex-col">
      <Navbar />

      <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 py-5 sm:py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-black mb-5 sm:mb-8 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Products
        </button>

        {/* Product Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 items-start">
          {/* Left Column: Product Image Showcase */}
          <div className="space-y-4">
            <div className="relative aspect-square bg-gray-50 rounded-2xl sm:rounded-3xl overflow-hidden border border-gray-100 flex items-center justify-center p-3 sm:p-6">
              {discountBadge && (
                <span className="absolute top-4 left-4 bg-orange-500 text-white text-[11px] font-black px-3 py-1.5 rounded-full flex items-center gap-1 shadow-md shadow-orange-500/20 z-10">
                  <Tag className="w-3 h-3" />
                  {discountBadge}
                </span>
              )}

              <button
                onClick={handleWishlistToggle}
                className={`absolute top-4 right-4 p-3 rounded-full shadow-md transition-all z-10 cursor-pointer ${
                  isWishlisted
                    ? 'bg-red-50 text-red-500 border border-red-100'
                    : 'bg-white text-gray-400 hover:text-red-500 border border-gray-100'
                }`}
                aria-label="Add to Wishlist"
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-red-500' : ''}`} />
              </button>

              <img
                src={optimizeImageUrl(selectedImage || product.productImg, 900)}
                alt={product.title || product.name}
                width={800}
                height={800}
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-contain transition-transform duration-300 hover:scale-105"
              />
            </div>

            {/* Multi-image Thumbnail Gallery */}
            {Array.isArray(product.images) && product.images.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                {product.images.map((imgUrl, idx) => {
                  const isActive = (selectedImage || product.productImg) === imgUrl;
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImage(imgUrl)}
                      className={`w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-gray-50 ${
                        isActive ? 'border-orange-500 scale-105 shadow-md' : 'border-gray-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={optimizeImageUrl(imgUrl, 160)}
                        alt={`${product.title || product.name} ${idx + 1}`}
                        width={64}
                        height={64}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Product Information & Purchase Actions */}
          <div className="flex flex-col space-y-6">
            {/* Category & Ratings */}
            <div>
              {categoryName && (
                <span className="text-xs font-extrabold text-orange-500 uppercase tracking-wider">
                  {categoryName}
                </span>
              )}

              <h1 className="text-xl sm:text-3xl font-black text-gray-900 mt-1 break-words">
                {product.title || product.name}
              </h1>

              <div className="flex items-center gap-3 mt-3">
                <div className="flex items-center text-amber-400 gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <span className="text-xs font-bold text-gray-900">4.9</span>
                <span className="text-gray-300">•</span>
                <span className="text-xs font-medium text-gray-500">128 Reviews</span>
              </div>
            </div>

            {/* Price Tag */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="text-2xl sm:text-3xl font-black text-gray-900">Rs. {displayPrice}</span>
              {originalPrice && (
                <span className="text-base sm:text-lg font-bold text-gray-400 line-through">
                  Rs. {originalPrice}
                </span>
              )}
              {!isOutOfStock && !isLowStock && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  {activeSizeStock} {activeSizeStock === 1 ? 'piece' : 'pieces'} available
                  {activeSizeObj?.label ? ` (${activeSizeObj.label})` : ''}
                </span>
              )}
              {isLowStock && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-extrabold animate-pulse">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                  Only {activeSizeStock} left{activeSizeObj?.label ? ` in ${activeSizeObj.label}` : ''}!
                </span>
              )}
              {isOutOfStock && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-900 text-white text-xs font-extrabold uppercase tracking-wider">
                  Out of Stock
                </span>
              )}
            </div>

            {/* Product Description */}
            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line break-words">
              {product.description || 'No detailed description available for this product.'}
            </p>

            <hr className="border-gray-100" />

            {hasCustomSizePricing || isSiliconProduct ? (
              /* SIZE-WISE DYNAMIC PRICING / SILICON SELECTOR */
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-gray-700">
                    Select Size ({resolvedSizes.map((s) => s.label).join(' / ')})
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsSizeChartOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 underline underline-offset-4 cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    Size Chart &amp; Care Instructions
                  </button>
                </div>

                {activeSizeObj && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold ${
                      activeSizeStock <= 0
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : activeSizeStock <= 3
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {activeSizeStock <= 0 ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      Selected Size: <strong>{activeSizeObj.label}</strong>
                      {activeSizeObj.hint && (
                        <span className="font-normal opacity-80">• {activeSizeObj.hint}</span>
                      )}
                    </span>
                    <span>
                      {activeSizeStock <= 0
                        ? 'Out of Stock'
                        : `${activeSizeStock} ${activeSizeStock === 1 ? 'piece' : 'pieces'} available`}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {resolvedSizes.map((sz) => {
                    const available = isSizeAvailable(sz);
                    const isSelected = available && activeSizeObj?.code === sz.code;
                    const szQty = sz.stock !== null && sz.stock !== undefined ? Number(sz.stock) : null;
                    const effectivePrice =
                      Number(sz.finalPrice) > 0
                        ? Number(sz.finalPrice)
                        : computeFinalUnitPrice(product);
                    return (
                      <button
                        key={sz.code}
                        type="button"
                        disabled={!available}
                        onClick={() => handleSelectSize(sz)}
                        className={`p-3.5 rounded-xl border text-left transition-all relative ${
                          !available
                            ? 'border-red-100 bg-gray-100 text-gray-400 cursor-not-allowed opacity-75'
                            : isSelected
                            ? 'border-orange-500 bg-orange-500 text-white shadow-md shadow-orange-500/20 cursor-pointer'
                            : 'border-gray-200 bg-gray-50/70 text-gray-800 hover:border-orange-400 hover:bg-white cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-sm font-extrabold ${!available ? 'line-through' : ''}`}>
                            {sz.label}
                          </span>
                          {hasCustomSizePricing && effectivePrice > 0 && (
                            <span
                              className={`text-xs font-black ${
                                !available ? 'text-gray-400' : isSelected ? 'text-white' : 'text-orange-600'
                              }`}
                            >
                              Rs. {effectivePrice.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <span
                          className={`block text-[10px] mt-1 ${
                            !available ? 'text-red-500 font-bold' : isSelected ? 'text-white/90' : 'text-gray-500'
                          }`}
                        >
                          {!available ? (
                            'Sold Out'
                          ) : (
                            <>
                              {sz.hint}
                              {hasCustomSizePricing && sz.originalPrice > effectivePrice && (
                                <>
                                  {sz.hint ? ' • ' : ''}
                                  <span className="line-through opacity-80">
                                    Rs. {sz.originalPrice.toLocaleString()}
                                  </span>
                                </>
                              )}
                              {szQty !== null && szQty > 0 && (
                                <span
                                  className={`block font-bold mt-1 ${
                                    szQty <= 3
                                      ? isSelected
                                        ? 'text-amber-100'
                                        : 'text-red-600'
                                      : isSelected
                                      ? 'text-white'
                                      : 'text-emerald-700'
                                  }`}
                                >
                                  {szQty <= 3
                                    ? `Only ${szQty} left`
                                    : `${szQty} pcs available`}
                                </span>
                              )}
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* UNIFIED SIZE AVAILABILITY SELECTOR (Clothing / Undergarments 32–52) */
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-gray-700">
                    Select Size
                    {activeSizeObj?.label && !isOutOfStock && (
                      <span className="ml-2 text-orange-600 normal-case font-bold">
                        ({activeSizeObj.label})
                      </span>
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsSizeChartOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 underline underline-offset-4 cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    {isUndergarmentProduct ? 'Size Chart (32–52)' : 'Size Guide (Inches)'}
                  </button>
                </div>

                {activeSizeObj && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold ${
                      activeSizeStock <= 0
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : activeSizeStock <= 3
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {activeSizeStock <= 0 ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      Selected Size: <strong>{activeSizeObj.label}</strong>
                      {activeSizeObj.hint && (
                        <span className="font-normal opacity-80">• {activeSizeObj.hint}</span>
                      )}
                    </span>
                    <span>
                      {activeSizeStock <= 0
                        ? 'Out of Stock'
                        : `${activeSizeStock} ${activeSizeStock === 1 ? 'piece' : 'pieces'} available`}
                    </span>
                  </div>
                )}

                <div
                  className={`grid gap-2 ${
                    isUndergarmentProduct || resolvedSizes.some((s) => /^(32|34|36|38|40|42|44|46|48|50|52)$/.test(s.code))
                      ? 'grid-cols-4 sm:grid-cols-6'
                      : 'grid-cols-3 sm:grid-cols-6'
                  }`}
                >
                  {resolvedSizes.map((sz) => {
                    const available = isSizeAvailable(sz);
                    const isSelected = available && activeSizeObj?.code === sz.code;
                    const szQty = sz.stock !== null && sz.stock !== undefined ? Number(sz.stock) : null;
                    return (
                      <button
                        key={sz.code}
                        type="button"
                        disabled={!available}
                        onClick={() => handleSelectSize(sz)}
                        className={`py-2.5 px-2 rounded-xl border text-center transition-all relative ${
                          !available
                            ? 'border-red-100 bg-gray-100 text-gray-400 cursor-not-allowed opacity-75'
                            : isSelected
                            ? 'border-orange-500 bg-orange-500 text-white shadow-md shadow-orange-500/20 cursor-pointer'
                            : 'border-gray-200 bg-gray-50/70 text-gray-800 hover:border-orange-400 hover:bg-white cursor-pointer'
                        }`}
                      >
                        <span className={`block text-xs font-extrabold ${!available ? 'line-through' : ''}`}>
                          {sz.label}
                        </span>
                        {!available ? (
                          <span className="block text-[9px] font-bold text-red-500 mt-0.5">
                            Out of Stock
                          </span>
                        ) : szQty !== null && szQty > 0 ? (
                          <span
                            className={`block text-[9px] font-bold mt-0.5 ${
                              szQty <= 3
                                ? isSelected
                                  ? 'text-amber-100'
                                  : 'text-red-600'
                                : isSelected
                                ? 'text-white/95'
                                : 'text-emerald-700'
                            }`}
                          >
                            {szQty <= 3 ? `Only ${szQty} left` : `${szQty} pcs`}
                          </span>
                        ) : null}
                        {available && sz.hint && (
                          <span
                            className={`block text-[9px] mt-0.5 truncate ${
                              isSelected ? 'text-white/85' : 'text-gray-400'
                            }`}
                          >
                            {sz.hint}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Selector & Action Buttons */}
            {isOutOfStock ? (
              <div className="pt-2 space-y-3">
                <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/70 space-y-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                      <Bell className="w-4 h-4 text-orange-600" />
                      Currently Sold Out
                    </p>
                    <p className="text-xs text-amber-800 mt-1">
                      This dress is temporarily out of stock. Get an instant restock alert on Email or WhatsApp as soon as fresh pieces arrive.
                    </p>
                  </div>

                  {!isNotifyOpen && !notifySubscribed ? (
                    <button
                      type="button"
                      onClick={() => setIsNotifyOpen(true)}
                      className="w-full py-3.5 px-5 bg-black hover:bg-orange-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Bell className="w-4 h-4" /> Notify Me on Email / WhatsApp
                    </button>
                  ) : notifySubscribed ? (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-800 text-xs font-bold">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      You&apos;re subscribed! We&apos;ll alert you immediately when this dress returns.
                    </div>
                  ) : (
                    <form onSubmit={handleStockAlertSubmit} className="space-y-3 pt-1">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setNotifyChannel('email')}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            notifyChannel === 'email'
                              ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
                              : 'bg-white text-gray-700 border-gray-200 hover:border-orange-300'
                          }`}
                        >
                          <Mail className="w-3.5 h-3.5" /> Email Alert
                        </button>
                        <button
                          type="button"
                          onClick={() => setNotifyChannel('whatsapp')}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            notifyChannel === 'whatsapp'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white text-gray-700 border-gray-200 hover:border-emerald-300'
                          }`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Alert
                        </button>
                      </div>

                      {notifyChannel === 'email' ? (
                        <input
                          type="email"
                          required
                          value={notifyEmail}
                          onChange={(e) => setNotifyEmail(e.target.value)}
                          placeholder="Enter your email (e.g. ayesha@gmail.com)"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs text-gray-900 focus:outline-none focus:border-orange-500"
                        />
                      ) : (
                        <input
                          type="tel"
                          required
                          value={notifyWhatsapp}
                          onChange={(e) => setNotifyWhatsapp(e.target.value)}
                          placeholder="Enter WhatsApp number (e.g. 0300-1234567)"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
                        />
                      )}

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={notifySubmitting}
                          className="flex-1 py-3 px-4 bg-black hover:bg-orange-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {notifySubmitting ? 'Saving Alert...' : 'Confirm Restock Alert'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsNotifyOpen(false)}
                          className="px-3.5 py-3 border border-gray-200 bg-white text-gray-600 text-xs font-bold rounded-xl hover:bg-gray-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">
                      Quantity
                    </label>
                    {isLowStock ? (
                      <span className="text-[11px] font-bold text-red-600">
                        Hurry! Only {activeSizeStock} piece{activeSizeStock === 1 ? '' : 's'} remaining{activeSizeObj?.label ? ` in size ${activeSizeObj.label}` : ''}
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-emerald-700">
                        {activeSizeStock} piece{activeSizeStock === 1 ? '' : 's'} available{activeSizeObj?.label ? ` in ${activeSizeObj.label}` : ''}
                      </span>
                    )}
                  </div>
                  <div className="inline-flex items-center border border-gray-200 rounded-xl p-1 bg-gray-50">
                    <button
                      onClick={() => handleQuantityChange('decrease')}
                      disabled={quantity <= 1}
                      className="p-2 hover:bg-white rounded-lg transition-colors text-gray-600 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-5 text-sm font-bold text-gray-900">{quantity}</span>
                    <button
                      onClick={() => handleQuantityChange('increase')}
                      disabled={activeSizeStock > 0 && quantity >= activeSizeStock}
                      className="p-2 hover:bg-white rounded-lg transition-colors text-gray-600 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    onClick={handleAddToCart}
                    className="flex-1 py-4 px-6 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" /> Add To Cart
                  </button>

                  <button
                    onClick={handleBuyNow}
                    className="flex-1 py-4 px-6 bg-black hover:bg-gray-800 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Buy Now
                  </button>
                </div>
              </>
            )}

            {/* Direct WhatsApp Order & Share Rich Preview */}
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={`https://wa.me/923371527111?text=${encodeURIComponent(
                  `Salam ShaAhm Collections!\nI want to order: ${product.title || product.name}\nOption / Size: ${activeVariantText}\nPrice: Rs. ${displayPrice}\nQuantity: ${quantity}\nProduct Link: ${
                    API_BASE.startsWith('http') ? API_BASE : `${window.location.origin}${API_BASE}`
                  }/share/product/${activeProductId}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" /> Order on WhatsApp
              </a>

              <button
                type="button"
                onClick={async () => {
                  const publicApiBase = API_BASE.startsWith('http')
                    ? API_BASE
                    : `${window.location.origin}${API_BASE}`;
                  const shareUrl = `${publicApiBase}/share/product/${activeProductId}`;
                  const shareTitle = `${product.title || product.name} — Rs. ${displayPrice}`;
                  if (navigator.share) {
                    try {
                      await navigator.share({ title: shareTitle, url: shareUrl });
                      return;
                    } catch {
                      // Fall back to clipboard copy
                    }
                  }
                  try {
                    await navigator.clipboard.writeText(shareUrl);
                    toast.success('Rich product share link copied!');
                  } catch {
                    toast.info(shareUrl);
                  }
                }}
                className="py-3.5 px-5 border border-gray-200 dark:border-white/15 bg-white dark:bg-[#240913] hover:border-orange-500 text-gray-800 dark:text-[#f5f0e8] font-bold text-xs uppercase tracking-wider rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-orange-500" /> Share
              </button>
            </div>

            {/* Value Proposition Badges */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-gray-100">
              <div className="flex flex-col items-center text-center p-3 rounded-2xl bg-gray-50">
                <Truck className="w-5 h-5 text-orange-500 mb-1" />
                <span className="text-[11px] font-bold text-gray-900">Delivery Available</span>
                <span className="text-[10px] text-gray-400">Across Pakistan</span>
              </div>

              <div className="flex flex-col items-center text-center p-3 rounded-2xl bg-gray-50">
                <ShieldCheck className="w-5 h-5 text-orange-500 mb-1" />
                <span className="text-[11px] font-bold text-gray-900">100% Authentic</span>
                <span className="text-[10px] text-gray-400">Guaranteed quality</span>
              </div>

              <div className="flex flex-col items-center text-center p-3 rounded-2xl bg-gray-50">
                <RotateCcw className="w-5 h-5 text-orange-500 mb-1" />
                <span className="text-[11px] font-bold text-gray-900">No Return Policy</span>
                <span className="text-[10px] text-gray-400">Check before purchase</span>
              </div>
            </div>
          </div>
        </div>

        {/* SIZE CHART & CARE INSTRUCTIONS */}
        {(hasCustomSizePricing || isSiliconProduct || product.sizeChartImg || resolvedCareLines.length > 0 || (parsedChartRows && parsedChartRows.length > 0)) && (
          <section className="mt-14 pt-10 border-t border-gray-100">
            <div className="rounded-3xl border border-orange-200/70 bg-gradient-to-br from-orange-50/60 via-white to-orange-50/30 p-5 sm:p-8 shadow-sm space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className={`${(product.sizeChartImg || isSiliconProduct) ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-4`}>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-orange-600">
                    <Ruler className="w-3.5 h-3.5" />
                    Size Guide &amp; Usage Instructions
                  </div>
                  <h2 className="text-2xl font-black text-gray-900">
                    How to Choose Your Size &amp; Care Instructions
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                    Match your current bra cup size with the measurement chart to pick the ideal fit. Our post-mastectomy silicone forms balance natural weight and contour comfortably inside pocket or mastectomy bras.
                  </p>

                  {(hasCustomSizePricing || isSiliconProduct) && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {resolvedSizes.map((sz) => {
                        const available = isSizeAvailable(sz);
                        const isCurrent = available && activeSizeObj?.code === sz.code;
                        const szQty = sz.stock !== null && sz.stock !== undefined ? Number(sz.stock) : null;
                        const effectivePrice =
                          Number(sz.finalPrice) > 0
                            ? Number(sz.finalPrice)
                            : computeFinalUnitPrice(product);
                        return (
                          <button
                            key={sz.code}
                            type="button"
                            disabled={!available}
                            onClick={() => handleSelectSize(sz)}
                            className={`p-3 rounded-xl border text-left transition-all ${
                              !available
                                ? 'border-red-100 bg-gray-100 text-gray-400 cursor-not-allowed opacity-75'
                                : isCurrent
                                ? 'border-orange-500 bg-orange-500 text-white shadow-sm cursor-pointer'
                                : 'border-gray-200 bg-white hover:border-orange-400 text-gray-800 cursor-pointer'
                            }`}
                          >
                            <p className={`text-xs font-extrabold ${!available ? 'line-through' : ''}`}>{sz.label}</p>
                            <p className={`text-[10px] mt-0.5 ${!available ? 'text-red-500 font-bold' : isCurrent ? 'text-white/90' : 'text-gray-500'}`}>
                              {!available ? 'Sold Out' : sz.hint}
                            </p>
                            {available && szQty !== null && (
                              <p className={`text-[10px] font-bold mt-0.5 ${isCurrent ? 'text-amber-100' : 'text-emerald-700'}`}>
                                {szQty} pcs available
                              </p>
                            )}
                            {hasCustomSizePricing && effectivePrice > 0 && (
                              <p className={`text-xs font-bold mt-1 ${!available ? 'text-gray-400' : isCurrent ? 'text-white' : 'text-orange-600'}`}>
                                Rs. {effectivePrice.toLocaleString()}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {resolvedCareLines.length > 0 && (
                    <div className="rounded-2xl bg-white border border-gray-200 p-4 space-y-2 text-xs text-gray-700">
                      <p className="font-extrabold text-gray-900 uppercase tracking-wider text-[11px]">
                        Care &amp; Wearing Instructions:
                      </p>
                      <ul className="space-y-1.5 text-xs leading-relaxed">
                        {resolvedCareLines.map((line, idx) => {
                          const colonIdx = line.indexOf(':');
                          return (
                            <li key={idx}>
                              •{' '}
                              {colonIdx > 0 && colonIdx < 28 ? (
                                <>
                                  <strong>{line.slice(0, colonIdx + 1)}</strong>
                                  {line.slice(colonIdx + 1)}
                                </>
                              ) : (
                                line
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>

                {(product.sizeChartImg || isSiliconProduct) && (
                  <div className="lg:col-span-6">
                    <div className="rounded-2xl overflow-hidden border border-gray-200 bg-white shadow-md">
                      <img
                        src={resolvedSizeChartImg}
                        alt="Size Chart and Measurement Guide"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-auto object-contain"
                      />
                    </div>
                  </div>
                )}
              </div>

              {(isSiliconProduct || (parsedChartRows && parsedChartRows.length > 0)) && (
                <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-extrabold uppercase tracking-wider text-[11px]">
                        <th className="px-3.5 py-2.5">Tier</th>
                        <th className="px-3.5 py-2.5">Size</th>
                        <th className="px-3.5 py-2.5">Suitable Bra Sizes</th>
                        <th className="px-3.5 py-2.5">Weight</th>
                        <th className="px-3.5 py-2.5">H × W × D (cm)</th>
                        <th className="px-3.5 py-2.5">Availability</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {resolvedSiliconChartRows.map((row, idx) => {
                        const matchedObj = findMatchingSizeForChartRow(row);
                        const rowAvailable = matchedObj ? isSizeAvailable(matchedObj) : stockCount > 0;
                        const rowQty =
                          matchedObj && matchedObj.stock !== null && matchedObj.stock !== undefined
                            ? Number(matchedObj.stock)
                            : null;
                        const isCurrent = matchedObj && activeSizeObj?.code === matchedObj.code;
                        return (
                          <tr
                            key={`${row.size}-${idx}`}
                            onClick={() => {
                              if (!matchedObj) return;
                              if (!rowAvailable) {
                                toast.error(`${matchedObj.label} is currently out of stock.`);
                                return;
                              }
                              handleSelectSize(matchedObj);
                              toast.success(`Selected ${matchedObj.label}`);
                            }}
                            className={`transition-colors ${
                              !rowAvailable
                                ? 'bg-gray-50 text-gray-400 cursor-not-allowed'
                                : isCurrent
                                ? 'bg-orange-50/90 text-orange-950 font-bold cursor-pointer'
                                : matchedObj
                                ? 'hover:bg-gray-50 text-gray-700 cursor-pointer'
                                : 'text-gray-700'
                            }`}
                          >
                            <td className="px-3.5 py-2.5 font-extrabold text-orange-600 whitespace-nowrap">
                              {row.group || '—'}
                            </td>
                            <td className="px-3.5 py-2.5 font-bold text-gray-900 whitespace-nowrap">
                              {row.size || '—'}
                            </td>
                            <td className="px-3.5 py-2.5">{row.braSizes || '—'}</td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">{row.weight || '—'}</td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              {[row.height, row.width, row.depth].filter(Boolean).join(' × ') || '—'}
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              {!rowAvailable ? (
                                <span className="text-[11px] font-bold text-red-500">Out of Stock</span>
                              ) : rowQty !== null ? (
                                <span className="text-[11px] font-bold text-emerald-700">
                                  {rowQty} pcs available
                                </span>
                              ) : (
                                <span className="text-[11px] font-bold text-emerald-700">Available</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* COMPLETE THE LOOK (Matching Dupatta / Trouser / Complementary Pieces) */}
        {completeLookItems.length > 0 && (
          <section className="mt-16 pt-10 border-t border-gray-100 dark:border-white/10">
            <div className="rounded-3xl border border-orange-200/70 bg-gradient-to-br from-orange-50/70 via-amber-50/30 to-white p-5 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-orange-600 font-extrabold text-xs uppercase tracking-wider mb-1">
                    <Layers className="w-4 h-4" />
                    Pair &amp; Style Together
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-gray-900">
                    Complete the Look
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Matching dupattas, bottoms &amp; complementary ensembles curated for this outfit.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAddCompleteLookBundle}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-black hover:bg-orange-600 text-white text-xs font-extrabold uppercase tracking-wider shadow-md transition-all cursor-pointer shrink-0"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add Complete Look (Rs. {Math.round(completeLookTotal).toLocaleString()})
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {completeLookItems.map((item) => {
                  const unitPrice = computeFinalUnitPrice(item);
                  const itemId = item.id || item._id;
                  return (
                    <div
                      key={itemId}
                      onClick={() => navigate(`/product/${itemId}`, { state: { product: item } })}
                      className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-gray-200/80 hover:border-orange-400 hover:shadow-md transition-all cursor-pointer group"
                    >
                      <div className="w-20 h-20 rounded-xl bg-gray-50 overflow-hidden shrink-0 border border-gray-100">
                        <img
                          src={optimizeImageUrl(item.productImg, 200)}
                          alt={item.title || item.name}
                          width={80}
                          height={80}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        {item.category?.name && (
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 block">
                            {item.category.name}
                          </span>
                        )}
                        <h3 className="text-xs font-bold text-gray-900 truncate mt-0.5">
                          {item.title || item.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm font-black text-gray-900">
                            Rs. {unitPrice.toLocaleString()}
                          </span>
                          {Number(item.Discount) > 0 && (
                            <span className="text-[11px] text-gray-400 line-through">
                              Rs. {Number(item.price).toLocaleString()}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddMatchingItem(item);
                          }}
                          className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-500 text-orange-700 hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Add Match
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* YOU MAY ALSO LIKE (Similar Collection) */}
        {relatedProducts.length > 0 && (
          <section className="mt-14 pt-10 border-t border-gray-100 dark:border-white/10">
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="flex items-center gap-1.5 text-orange-500 font-extrabold text-xs uppercase tracking-wider mb-1">
                  <Sparkles className="w-4 h-4" />
                  Similar Collection
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-[#f5f0e8]">
                  You May Also Like
                </h2>
              </div>
              {(product?.CategoryId || product?.category?.id) && (
                <button
                  type="button"
                  onClick={() => navigate(`/category/${product?.CategoryId || product?.category?.id}`)}
                  className="text-xs font-bold text-orange-500 hover:underline cursor-pointer"
                >
                  View All →
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id || rel._id} product={rel} />
              ))}
            </div>
          </section>
        )}

        {/* RECENTLY VIEWED DRESSES */}
        {recentlyViewed.length > 0 && (
          <section className="mt-14 pt-10 border-t border-gray-100 dark:border-white/10">
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="flex items-center gap-1.5 text-gray-500 font-extrabold text-xs uppercase tracking-wider mb-1">
                  <History className="w-4 h-4 text-orange-500" />
                  Your Browsing History
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-[#f5f0e8]">
                  Recently Viewed
                </h2>
              </div>
              <span className="text-xs font-semibold text-gray-400">
                {recentlyViewed.length} {recentlyViewed.length === 1 ? 'dress' : 'dresses'}
              </span>
            </div>

            <div className="flex overflow-x-auto gap-3 sm:gap-4 pb-4 no-scrollbar scroll-smooth">
              {recentlyViewed.map((item) => (
                <div key={item.id || item._id} className="w-[168px] sm:w-52 shrink-0">
                  <ProductCard product={item} />
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />

      {/* INTERACTIVE SIZE GUIDE MODAL (INCHES) */}
      {isSizeChartOpen && (
        <div
          onClick={() => setIsSizeChartOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-white border border-gray-200 p-4 sm:p-7 shadow-2xl space-y-5 max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-orange-500">
                  <Ruler className="w-3.5 h-3.5" />
                  ShaAhm Collections Fit Guide
                </div>
                <h3 className="text-lg sm:text-xl font-black text-gray-900 mt-0.5">
                  {isSiliconProduct
                    ? 'Silicone Breast Form Size Chart & Guide'
                    : isUndergarmentProduct
                    ? 'Undergarments Size Chart (32–52)'
                    : 'Ladies Eastern & Bridal Size Chart (Inches)'}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {isSiliconProduct
                    ? 'Click any row below to select Small, Medium, or Large automatically.'
                    : 'Click any available size row below to select it directly.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSizeChartOpen(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {hasCustomSizePricing || isSiliconProduct ? (
              <>
                {(product.sizeChartImg || isSiliconProduct) && (
                  <div className="rounded-2xl overflow-hidden border border-gray-200 bg-white">
                    <img
                      src={resolvedSizeChartImg}
                      alt="Size Chart Measurement Guide"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-auto object-contain"
                    />
                  </div>
                )}

                <div className="overflow-x-auto rounded-2xl border border-gray-200">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-extrabold uppercase tracking-wider text-[11px]">
                        <th className="px-3 py-2.5">Tier</th>
                        <th className="px-3 py-2.5">Size</th>
                        <th className="px-3 py-2.5">Suitable Bra Sizes</th>
                        <th className="px-3 py-2.5">Weight</th>
                        <th className="px-3 py-2.5">H × W × D (cm)</th>
                        <th className="px-3 py-2.5">Availability</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {resolvedSiliconChartRows.map((row, idx) => {
                        const matchedObj = findMatchingSizeForChartRow(row);
                        const isCurrent = matchedObj && activeSizeObj?.code === matchedObj.code;
                        const tierAvailable = matchedObj ? isSizeAvailable(matchedObj) : stockCount > 0;
                        const rowQty =
                          matchedObj && matchedObj.stock !== null && matchedObj.stock !== undefined
                            ? Number(matchedObj.stock)
                            : null;
                        return (
                          <tr
                            key={`${row.size}-${idx}`}
                            onClick={() => {
                              if (!matchedObj) {
                                toast.info(`Size ${row.size} is shown for reference.`);
                                return;
                              }
                              if (!tierAvailable) {
                                toast.error(`${matchedObj.label} is currently out of stock.`);
                                return;
                              }
                              handleSelectSize(matchedObj);
                              setIsSizeChartOpen(false);
                              toast.success(`Selected ${matchedObj.label} (Size ${row.size})`);
                            }}
                            className={`transition-colors ${
                              !tierAvailable
                                ? 'bg-gray-50 text-gray-400 cursor-not-allowed'
                                : isCurrent
                                ? 'bg-orange-50/90 text-orange-950 font-bold cursor-pointer'
                                : 'hover:bg-gray-50 text-gray-700 cursor-pointer'
                            }`}
                          >
                            <td className="px-3 py-2.5 font-extrabold text-orange-600 whitespace-nowrap">
                              {row.group || '—'}
                            </td>
                            <td className="px-3 py-2.5 font-bold text-gray-900">{row.size || '—'}</td>
                            <td className="px-3 py-2.5">{row.braSizes || '—'}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{row.weight || '—'}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              {[row.height, row.width, row.depth].filter(Boolean).join(' × ') || '—'}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              {!tierAvailable ? (
                                <span className="text-[11px] font-bold text-red-500">Out of Stock</span>
                              ) : rowQty !== null ? (
                                <span className="text-[11px] font-bold text-emerald-700">
                                  {rowQty} pcs
                                </span>
                              ) : (
                                <span className="text-[11px] font-bold text-emerald-700">Available</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ) : isUndergarmentProduct ? (
              <>
                <div className="overflow-x-auto rounded-2xl border border-gray-200">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-extrabold uppercase tracking-wider text-[11px]">
                        <th className="px-3.5 py-3">Size</th>
                        <th className="px-3.5 py-3">Underbust (Inches)</th>
                        <th className="px-3.5 py-3">Full Bust (Inches)</th>
                        <th className="px-3.5 py-3">Availability</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {UNDERGARMENT_SIZE_CHART_ROWS.map((row) => {
                        const szObj = resolvedSizes.find((s) => s.code === row.size);
                        const isAvailable = szObj ? isSizeAvailable(szObj) : false;
                        const isCurrent = isAvailable && activeSizeObj?.code === row.size;
                        const szQty = szObj?.stock !== null && szObj?.stock !== undefined ? Number(szObj.stock) : null;
                        return (
                          <tr
                            key={row.size}
                            onClick={() => {
                              if (!isAvailable) {
                                toast.error(`Size ${row.size} is currently unavailable.`);
                                return;
                              }
                              handleSelectSize(szObj);
                              setIsSizeChartOpen(false);
                              toast.success(`Selected size: ${row.size}`);
                            }}
                            className={`transition-colors ${
                              !isAvailable
                                ? 'bg-gray-50 text-gray-400 cursor-not-allowed'
                                : isCurrent
                                ? 'bg-orange-50/90 text-orange-950 font-bold cursor-pointer'
                                : 'hover:bg-gray-50 text-gray-700 cursor-pointer'
                            }`}
                          >
                            <td className="px-3.5 py-2.5 font-extrabold text-gray-900 whitespace-nowrap">
                              <span className={!isAvailable ? 'line-through text-gray-400' : ''}>{row.size}</span>
                              {isCurrent && (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-orange-500 text-white text-[9px]">
                                  Selected
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">{row.underbust}</td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">{row.bust}</td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              {!isAvailable ? (
                                <span className="text-[11px] font-bold text-red-500">Out of Stock</span>
                              ) : szQty !== null ? (
                                <span className="text-[11px] font-bold text-emerald-600">{szQty} in stock</span>
                              ) : (
                                <span className="text-[11px] font-bold text-emerald-600">Available</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-3.5 text-xs text-amber-950 space-y-1">
                  <p className="font-bold">Fit Guidance:</p>
                  <p className="text-[11px] leading-relaxed text-amber-900">
                    Measure snugly around your ribcage directly under the bust for band size (32–52). Only available sizes can be selected above.
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="overflow-x-auto rounded-2xl border border-gray-200">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-extrabold uppercase tracking-wider text-[11px]">
                        <th className="px-3.5 py-3">Size</th>
                        <th className="px-3.5 py-3">Chest</th>
                        <th className="px-3.5 py-3">Waist</th>
                        <th className="px-3.5 py-3">Hip</th>
                        <th className="px-3.5 py-3">Shoulder</th>
                        <th className="px-3.5 py-3">Shirt Length</th>
                        <th className="px-3.5 py-3">Trouser</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {CLOTHING_SIZE_CHART_ROWS.map((row) => {
                        const szObj = resolvedSizes.find(
                          (s) => s.code.toLowerCase() === row.size.toLowerCase()
                        );
                        const isAvailable = szObj ? isSizeAvailable(szObj) : false;
                        const isCurrent = isAvailable && activeSizeObj?.code?.toLowerCase() === row.size.toLowerCase();
                        return (
                          <tr
                            key={row.size}
                            onClick={() => {
                              if (!isAvailable) {
                                toast.error(`Size ${row.size} is currently unavailable.`);
                                return;
                              }
                              handleSelectSize(szObj);
                              setIsSizeChartOpen(false);
                              toast.success(`Selected size: ${row.size}`);
                            }}
                            className={`transition-colors ${
                              !isAvailable
                                ? 'bg-gray-50 text-gray-400 cursor-not-allowed'
                                : isCurrent
                                ? 'bg-orange-50/90 text-orange-950 font-bold cursor-pointer'
                                : 'hover:bg-gray-50 text-gray-700 cursor-pointer'
                            }`}
                          >
                            <td className="px-3.5 py-3 font-extrabold text-gray-900 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                <span className={!isAvailable ? 'line-through text-gray-400' : ''}>{row.size}</span>
                                {isCurrent && (
                                  <span className="px-1.5 py-0.5 rounded bg-orange-500 text-white text-[9px]">
                                    Selected
                                  </span>
                                )}
                                {!isAvailable && szObj && (
                                  <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-500 text-[9px]">
                                    Out of Stock
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap">{row.chest}</td>
                            <td className="px-3.5 py-3 whitespace-nowrap">{row.waist}</td>
                            <td className="px-3.5 py-3 whitespace-nowrap">{row.hip}</td>
                            <td className="px-3.5 py-3 whitespace-nowrap">{row.shoulder}</td>
                            <td className="px-3.5 py-3 whitespace-nowrap">{row.shirtLength}</td>
                            <td className="px-3.5 py-3 whitespace-nowrap">{row.trouserLength}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-3.5 text-xs text-amber-950 space-y-1">
                  <p className="font-bold">Fit Note:</p>
                  <p className="text-[11px] leading-relaxed text-amber-900">
                    • <strong>Free Size</strong> offers an adjustable comfortable fit suitable for S to L.<br />
                    • Only currently available sizes are selectable. Contact us on WhatsApp for any size help before placing your order.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
};

export default ProductDetail;
