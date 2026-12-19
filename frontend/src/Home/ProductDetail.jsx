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
  Scissors,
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
import Navbar from './NavBar';
import Footer from './Footer';
import CartDrawer from './Cartdrawer';
import ProductCard from './ProductsCrad';

const STITCHING_OPTIONS = [
  { id: 'Stitched', label: 'Stitched (Ready to Wear)', subtitle: 'Select your standard size' },
  { id: 'Unstitched', label: 'Unstitched Fabric', subtitle: '3-Piece / Fabric set' },
  { id: 'Custom Stitched', label: 'Custom Stitched', subtitle: 'Tailored to your measurements' },
];

const SIZE_OPTIONS = [
  { code: 'XS', label: 'XS', hint: 'Chest 34"' },
  { code: 'S', label: 'S', hint: 'Chest 36"' },
  { code: 'M', label: 'M', hint: 'Chest 38"' },
  { code: 'L', label: 'L', hint: 'Chest 41"' },
  { code: 'XL', label: 'XL', hint: 'Chest 44"' },
  { code: 'Free Size', label: 'Free Size', hint: 'Fits S to L' },
];

const SIZE_CHART_ROWS = [
  { size: 'XS', chest: '34"', waist: '28"', hip: '36"', shoulder: '13.5"', shirtLength: '38"', trouserLength: '37"' },
  { size: 'S', chest: '36"', waist: '30"', hip: '38"', shoulder: '14"', shirtLength: '39"', trouserLength: '38"' },
  { size: 'M', chest: '38"', waist: '32"', hip: '40"', shoulder: '14.5"', shirtLength: '40"', trouserLength: '38.5"' },
  { size: 'L', chest: '41"', waist: '35"', hip: '43"', shoulder: '15"', shirtLength: '41"', trouserLength: '39"' },
  { size: 'XL', chest: '44"', waist: '38"', hip: '46"', shoulder: '16"', shirtLength: '42"', trouserLength: '39.5"' },
  { size: 'Free Size', chest: '36" – 41"', waist: '30" – 35"', hip: '38" – 43"', shoulder: '14.5" – 15"', shirtLength: '40" – 41"', trouserLength: '38.5"' },
];

const SILICON_SIZE_OPTIONS = [
  {
    code: 'Small',
    label: 'Small',
    hint: 'Sizes 2–4 (150g–250g)',
    originalPrice: 12000,
    finalPrice: 10000,
    discountBadge: '17% OFF',
  },
  {
    code: 'Medium',
    label: 'Medium',
    hint: 'Sizes 5–8 (300g–600g)',
    originalPrice: 15000,
    finalPrice: 12000,
    discountBadge: '20% OFF',
  },
  {
    code: 'Large',
    label: 'Large',
    hint: 'Sizes 9–12 (700g–1000g)',
    originalPrice: 18000,
    finalPrice: 15000,
    discountBadge: '17% OFF',
  },
];

const SILICON_SIZE_CHART_ROWS = [
  { size: '2', group: 'Small', braSizes: '30B, 32A, 34AA', weight: '150g', height: '11.5', width: '13.5', depth: '3' },
  { size: '3', group: 'Small', braSizes: '30C, 32B, 34A, 36AA', weight: '200g', height: '12', width: '14', depth: '3.5' },
  { size: '4', group: 'Small', braSizes: '30D, 32C, 34B, 36A', weight: '250g', height: '12.5', width: '14.5', depth: '3.5' },
  { size: '5', group: 'Medium', braSizes: '30DD, 32D, 34C, 36B, 38A', weight: '300g', height: '13', width: '15', depth: '4.5' },
  { size: '6', group: 'Medium', braSizes: '30E, 32DD, 34D, 36C, 38B', weight: '400g', height: '13.5', width: '15.5', depth: '5.5' },
  { size: '7', group: 'Medium', braSizes: '30F, 32E, 34DD, 36D, 38C', weight: '500g', height: '14.5', width: '17', depth: '6.5' },
  { size: '8', group: 'Medium', braSizes: '30FF, 32F, 34E, 36DD, 38D', weight: '600g', height: '15', width: '17.5', depth: '7' },
  { size: '9', group: 'Large', braSizes: '32FF, 34F, 36E, 38DD, 40D', weight: '700g', height: '16', width: '17.5', depth: '7.5' },
  { size: '10', group: 'Large', braSizes: '32G, 34FF, 36F, 38E, 40DD', weight: '800g', height: '16', width: '18', depth: '8' },
  { size: '11', group: 'Large', braSizes: '34G, 36FF, 38F, 40E, 42DD', weight: '900g', height: '17', width: '18', depth: '8.5' },
  { size: '12', group: 'Large', braSizes: '36G, 38FF, 40F, 42E, 44DD', weight: '1000g', height: '17.5', width: '18.5', depth: '9' },
];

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

  // Stitching & Size Guide State
  const [stitchingType, setStitchingType] = useState('Stitched');
  const [selectedSize, setSelectedSize] = useState('M');
  const [customNotes, setCustomNotes] = useState('');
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
  const isOutOfStock = Boolean(product) && stockCount <= 0;
  const isLowStock = Boolean(product) && !isOutOfStock && stockCount <= 3;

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
      if (stockCount > 0 && quantity >= stockCount) {
        toast.info(`Only ${stockCount} piece${stockCount === 1 ? '' : 's'} available in stock.`);
        return;
      }
      setQuantity((prev) => prev + 1);
    } else if (type === 'decrease' && quantity > 1) {
      setQuantity((prev) => prev - 1);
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
  let categoryName = '';
  let isSiliconProduct = false;
  let hasCustomSizePricing = false;
  let resolvedSizeTiers = SILICON_SIZE_OPTIONS;
  let activeSiliconSize = SILICON_SIZE_OPTIONS[0];
  let resolvedSizeChartImg = '/products/silicon-size-chart.webp';
  let resolvedCareLines = [
    'Daily Cleaning: Wash gently with mild lukewarm soapy water and pat dry with a soft towel.',
    'Compatible Fit: Designed for mastectomy pocket bras and supportive everyday bras.',
    'Safe Storage: Store inside the provided cradle box when not in use to keep its natural contour intact.',
    'Precaution: Keep away from sharp objects, pins, and direct heat.',
  ];

  if (product) {
    categoryName = product.category?.name || product.categoryName || '';
    isSiliconProduct =
      categoryName.toLowerCase().includes('silicon') ||
      (product.title || product.name || '').toLowerCase().includes('silicone breast form');

    if (Array.isArray(product.sizePricing) && product.sizePricing.length > 0) {
      hasCustomSizePricing = true;
      resolvedSizeTiers = product.sizePricing.map((tier) => {
        const orig = Number(tier.originalPrice) || 0;
        const fin = Number(tier.finalPrice) || orig;
        const offPct = orig > fin && orig > 0 ? Math.round(((orig - fin) / orig) * 100) : 0;
        return {
          code: tier.code || tier.label,
          label: tier.label || tier.code,
          hint: tier.hint || '',
          originalPrice: orig,
          finalPrice: fin,
          discountBadge: offPct > 0 ? `${offPct}% OFF` : null,
        };
      });
    }

    if (product.sizeChartImg) {
      resolvedSizeChartImg = product.sizeChartImg;
    }

    if (product.instructions && String(product.instructions).trim()) {
      resolvedCareLines = String(product.instructions)
        .split(/\r?\n/)
        .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
        .filter(Boolean);
    }

    if (hasCustomSizePricing || isSiliconProduct) {
      activeSiliconSize =
        resolvedSizeTiers.find((s) => s.code === selectedSize) || resolvedSizeTiers[0];
      displayPrice = Number(activeSiliconSize.finalPrice).toFixed(2);
      originalPrice =
        activeSiliconSize.originalPrice > activeSiliconSize.finalPrice
          ? activeSiliconSize.originalPrice
          : null;
      discountBadge = activeSiliconSize.discountBadge;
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

  // Build clean variant label stored on cart item & orderItem.variant
  const getSelectedVariantLabel = () => {
    if (hasCustomSizePricing || isSiliconProduct) {
      return `Size: ${activeSiliconSize.label}`;
    }
    if (stitchingType === 'Unstitched') {
      return 'Unstitched';
    }
    if (stitchingType === 'Custom Stitched') {
      const note = customNotes.trim();
      return note ? `Custom Stitched (${selectedSize} - ${note})` : `Custom Stitched (${selectedSize})`;
    }
    return `Stitched - ${selectedSize}`;
  };

  const handleAddToCart = () => {
    if (!product || isOutOfStock || !requireLogin('add products to your cart')) return false;
    if (!hasCustomSizePricing && !isSiliconProduct && stitchingType !== 'Unstitched' && !selectedSize) {
      toast.error('Please select a dress size first.');
      return false;
    }
    const safeQty = stockCount > 0 ? Math.min(quantity, stockCount) : quantity;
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
              {isLowStock && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-extrabold animate-pulse">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                  Only {stockCount} left in stock!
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
              /* SIZE-WISE DYNAMIC PRICING SELECTOR */
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-gray-700">
                    Select Size ({resolvedSizeTiers.map((s) => s.label).join(' / ')})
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {resolvedSizeTiers.map((sz) => {
                    const isSelected = activeSiliconSize.code === sz.code;
                    return (
                      <button
                        key={sz.code}
                        type="button"
                        onClick={() => setSelectedSize(sz.code)}
                        className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                          isSelected
                            ? 'border-orange-500 bg-orange-500 text-white shadow-md shadow-orange-500/20'
                            : 'border-gray-200 bg-gray-50/70 text-gray-800 hover:border-orange-400 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-sm font-extrabold">{sz.label}</span>
                          <span
                            className={`text-xs font-black ${
                              isSelected ? 'text-white' : 'text-orange-600'
                            }`}
                          >
                            Rs. {sz.finalPrice.toLocaleString()}
                          </span>
                        </div>
                        <span
                          className={`block text-[10px] mt-1 ${
                            isSelected ? 'text-white/90' : 'text-gray-500'
                          }`}
                        >
                          {sz.hint}
                          {sz.originalPrice > sz.finalPrice && (
                            <>
                              {' • '}
                              <span className="line-through opacity-80">
                                Rs. {sz.originalPrice.toLocaleString()}
                              </span>
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                {/* STITCHING OPTION SELECTOR */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-extrabold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                      <Scissors className="w-3.5 h-3.5 text-orange-500" />
                      Stitching Option
                    </label>
                    <span className="text-[11px] font-semibold text-orange-600">
                      {activeVariantText}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {STITCHING_OPTIONS.map((opt) => {
                      const isSelected = stitchingType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStitchingType(opt.id)}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer relative ${
                            isSelected
                              ? 'border-orange-500 bg-orange-50/70 ring-1 ring-orange-500 shadow-xs'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-gray-900">{opt.label}</span>
                            {isSelected && (
                              <span className="w-4 h-4 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                                <Check className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-gray-500 mt-0.5">{opt.subtitle}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* SIZE SELECTOR + SIZE CHART TRIGGER (Hidden for Unstitched) */}
                {stitchingType !== 'Unstitched' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-extrabold uppercase tracking-wider text-gray-700">
                        Select Size
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsSizeChartOpen(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 underline underline-offset-4 cursor-pointer"
                      >
                        <Ruler className="w-3.5 h-3.5" />
                        Size Guide (Inches)
                      </button>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {SIZE_OPTIONS.map((sz) => {
                        const isSelected = selectedSize === sz.code;
                        return (
                          <button
                            key={sz.code}
                            type="button"
                            onClick={() => setSelectedSize(sz.code)}
                            className={`py-2.5 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                              isSelected
                                ? 'border-orange-500 bg-orange-500 text-white shadow-md shadow-orange-500/20'
                                : 'border-gray-200 bg-gray-50/70 text-gray-800 hover:border-orange-400 hover:bg-white'
                            }`}
                          >
                            <span className="block text-xs font-extrabold">{sz.label}</span>
                            <span
                              className={`block text-[9px] mt-0.5 ${
                                isSelected ? 'text-white/90' : 'text-gray-400'
                              }`}
                            >
                              {sz.hint}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Stitching Measurements Input */}
                    {stitchingType === 'Custom Stitched' && (
                      <div className="pt-1">
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">
                          Custom Measurements / Tailoring Notes (Inches)
                        </label>
                        <textarea
                          rows={2}
                          value={customNotes}
                          onChange={(e) => setCustomNotes(e.target.value)}
                          placeholder="e.g. Shirt Length 42, Chest 39, Waist 33, Sleeves 21, Trouser 38 (or leave blank & our tailor will confirm on WhatsApp)"
                          maxLength={180}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-orange-200 bg-orange-50/40 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-orange-500"
                        />
                      </div>
                    )}
                  </div>
                )}
              </>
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
                    {isLowStock && (
                      <span className="text-[11px] font-bold text-red-600">
                        Hurry! Only {stockCount} piece{stockCount === 1 ? '' : 's'} remaining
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
                      disabled={stockCount > 0 && quantity >= stockCount}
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
        {(hasCustomSizePricing || isSiliconProduct || product.sizeChartImg || product.instructions) && (
          <section className="mt-14 pt-10 border-t border-gray-100">
            <div className="rounded-3xl border border-orange-200/70 bg-gradient-to-br from-orange-50/60 via-white to-orange-50/30 p-5 sm:p-8 shadow-sm">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-6 space-y-4">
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
                      {resolvedSizeTiers.map((sz) => (
                        <button
                          key={sz.code}
                          type="button"
                          onClick={() => setSelectedSize(sz.code)}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            activeSiliconSize.code === sz.code
                              ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                              : 'border-gray-200 bg-white hover:border-orange-400 text-gray-800'
                          }`}
                        >
                          <p className="text-xs font-extrabold">{sz.label}</p>
                          <p className={`text-[10px] mt-0.5 ${activeSiliconSize.code === sz.code ? 'text-white/90' : 'text-gray-500'}`}>
                            {sz.hint}
                          </p>
                          <p className={`text-xs font-bold mt-1 ${activeSiliconSize.code === sz.code ? 'text-white' : 'text-orange-600'}`}>
                            Rs. {sz.finalPrice.toLocaleString()}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}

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
                    : 'Ladies Eastern & Bridal Size Chart (Inches)'}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {isSiliconProduct
                    ? 'Click any row below to select Small, Medium, or Large automatically.'
                    : 'Click any size row below to select it directly for your dress.'}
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
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {SILICON_SIZE_CHART_ROWS.map((row) => {
                        const isCurrent = activeSiliconSize.code === row.group;
                        return (
                          <tr
                            key={row.size}
                            onClick={() => {
                              setSelectedSize(row.group);
                              setIsSizeChartOpen(false);
                              toast.success(`Selected ${row.group} (Size ${row.size})`);
                            }}
                            className={`cursor-pointer transition-colors ${
                              isCurrent
                                ? 'bg-orange-50/90 text-orange-950 font-bold'
                                : 'hover:bg-gray-50 text-gray-700'
                            }`}
                          >
                            <td className="px-3 py-2.5 font-extrabold text-orange-600 whitespace-nowrap">
                              {row.group}
                            </td>
                            <td className="px-3 py-2.5 font-bold text-gray-900">{row.size}</td>
                            <td className="px-3 py-2.5">{row.braSizes}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{row.weight}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              {row.height} × {row.width} × {row.depth}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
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
                      {SIZE_CHART_ROWS.map((row) => {
                        const isCurrent = selectedSize === row.size;
                        return (
                          <tr
                            key={row.size}
                            onClick={() => {
                              setSelectedSize(row.size);
                              if (stitchingType === 'Unstitched') {
                                setStitchingType('Stitched');
                              }
                              setIsSizeChartOpen(false);
                              toast.success(`Selected size: ${row.size}`);
                            }}
                            className={`cursor-pointer transition-colors ${
                              isCurrent
                                ? 'bg-orange-50/90 text-orange-950 font-bold'
                                : 'hover:bg-gray-50 text-gray-700'
                            }`}
                          >
                            <td className="px-3.5 py-3 font-extrabold text-gray-900 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                {row.size}
                                {isCurrent && (
                                  <span className="px-1.5 py-0.5 rounded bg-orange-500 text-white text-[9px]">
                                    Selected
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
                  <p className="font-bold">Tailoring &amp; Fit Note:</p>
                  <p className="text-[11px] leading-relaxed text-amber-900">
                    • <strong>Free Size</strong> comes with inner stitching margins (loose/adjustable fit suitable for S to L).<br />
                    • For bridal &amp; festive outfits, select <strong>Custom Stitched</strong> to enter your exact length/chest measurements, or message us on WhatsApp after ordering.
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
