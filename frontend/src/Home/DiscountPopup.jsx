import React, { useEffect, useState } from 'react';
import { cachedGet } from '../utils/apiClient';
import { X, Tag, Sparkles, ChevronLeft, ChevronRight, ShoppingBag, ArrowRight } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { addToCart } from '../Slice/CartSlice';

const POPUP_SEEN_KEY = 'discount_popup_seen';

const DiscountPopup = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState(null);
  const [products, setProducts] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);

  useEffect(() => {
    const hasSeenPopup = sessionStorage.getItem(POPUP_SEEN_KEY);
    if (hasSeenPopup) return;

    let timerId = null;
    let cancelled = false;

    const loadPopupSettings = async () => {
      try {
        const res = await cachedGet('/popup-settings', 60_000);

        if (cancelled || !res?.success || !res?.data) return;

        const data = res.data;
        if (!data.isEnabled) return;

        const mode = data.mode || 'auto-discounts';
        const list = Array.isArray(data.products) ? data.products : [];

        // Only open if there's content to show
        if (mode !== 'custom-announcement' && list.length === 0) return;
        if (mode === 'custom-announcement' && !data.customTitle) return;

        setSettings(data);
        setProducts(list);

        const delayMs = Math.max(0, Number(data.delaySeconds ?? 1)) * 1000;
        timerId = setTimeout(() => {
          if (!cancelled) setIsOpen(true);
        }, delayMs);
      } catch (error) {
        console.error('Error loading popup settings:', error);
      }
    };

    loadPopupSettings();
    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        sessionStorage.setItem(POPUP_SEEN_KEY, 'true');
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleClose = () => {
    sessionStorage.setItem(POPUP_SEEN_KEY, 'true');
    setIsOpen(false);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % products.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + products.length) % products.length);
  };

  const handleAddToCart = (product) => {
    if (!isAuthenticated) {
      toast.error('Please login first to buy products.');
      handleClose();
      navigate('/login');
      return;
    }
    dispatch(
      addToCart({
        id: product.id || product._id,
        title: product.title || product.name,
        price: product.finalPrice || product.price,
        productImg: product.productImg,
        quantity: 1,
      })
    );
    handleClose();
  };

  const handleCustomCta = () => {
    const link = settings?.customCtaLink || '/discounts';
    handleClose();
    if (/^https?:\/\//i.test(link)) {
      window.open(link, '_blank', 'noopener,noreferrer');
    } else {
      navigate(link);
    }
  };

  if (!isOpen || !settings) return null;

  const isCustomMode = settings.mode === 'custom-announcement';
  const currentProduct = !isCustomMode ? products[currentIndex] : null;
  if (!isCustomMode && !currentProduct) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-gray-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Banner Header (Admin Configurable) */}
        <div className="bg-gradient-to-r from-[#17090e] via-[#260c16] to-[#17090e] px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between text-white sticky top-0 z-10">
          <div className="flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase truncate pr-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="truncate">{settings.heading || 'EXCLUSIVE LIMITED TIME OFFER'}</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close offer popup"
            className="p-1.5 rounded-full hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {isCustomMode ? (
          <div className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-center">
              {settings.customImage && (
                <div className="w-36 h-40 sm:w-40 sm:h-44 rounded-2xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                  <img
                    src={settings.customImage}
                    alt={settings.customTitle}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex-1 text-center sm:text-left">
                {settings.customBadge && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-50 text-orange-600 text-[11px] font-bold mb-2.5">
                    <Tag className="w-3 h-3" /> {settings.customBadge}
                  </span>
                )}
                <h3 className="text-xl font-black text-gray-900 leading-snug">
                  {settings.customTitle}
                </h3>
                {settings.customDescription && (
                  <p className="text-xs text-gray-500 mt-2 leading-relaxed">
                    {settings.customDescription}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleCustomCta}
                  className="mt-5 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition-all cursor-pointer"
                >
                  {settings.customCtaText || 'Shop Now'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              {Number(currentProduct.Discount) > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-orange-600 text-xs font-bold">
                  <Tag className="w-3.5 h-3.5" />
                  {currentProduct.Discount}% OFF
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-orange-600 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  Featured Pick
                </span>
              )}

              {products.length > 1 && (
                <span className="text-xs font-semibold text-gray-400">
                  Offer {currentIndex + 1} of {products.length}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigate(`/product/${currentProduct.id || currentProduct._id}`, {
                    state: { product: currentProduct },
                  });
                }}
                className="w-full aspect-square max-h-56 sm:max-h-none rounded-2xl overflow-hidden bg-gray-100 border border-gray-100 cursor-pointer group"
              >
                <img
                  src={currentProduct.productImg || '/logo.webp'}
                  alt={currentProduct.title || currentProduct.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </button>

              <div className="space-y-3">
                <h3 className="text-lg font-black text-gray-900 leading-snug">
                  {currentProduct.title || currentProduct.name}
                </h3>
                <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed">
                  {currentProduct.description}
                </p>

                <div className="flex items-baseline gap-2.5 pt-1">
                  <span className="text-2xl font-black text-gray-900">
                    Rs. {Number(currentProduct.finalPrice || currentProduct.price).toLocaleString()}
                  </span>
                  {Number(currentProduct.Discount) > 0 && (
                    <span className="text-xs font-semibold text-gray-400 line-through">
                      Rs. {Number(currentProduct.price).toLocaleString()}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleAddToCart(currentProduct)}
                  className="w-full py-3 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add To Cart
                </button>
              </div>
            </div>

            {/* Footer Pagination Controls */}
            {products.length > 1 && (
              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {products.map((p, idx) => (
                    <button
                      key={p.id || idx}
                      type="button"
                      aria-label={`View offer ${idx + 1}`}
                      onClick={() => setCurrentIndex(idx)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === currentIndex ? 'w-6 bg-orange-500' : 'w-1.5 bg-gray-300'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous offer"
                    onClick={handlePrev}
                    className="w-8 h-8 rounded-full border border-gray-200 hover:border-orange-500 hover:text-orange-500 flex items-center justify-center text-gray-600 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next offer"
                    onClick={handleNext}
                    className="w-8 h-8 rounded-full border border-gray-200 hover:border-orange-500 hover:text-orange-500 flex items-center justify-center text-gray-600 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DiscountPopup;
