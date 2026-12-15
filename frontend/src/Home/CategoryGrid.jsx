import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, ArrowRight, Loader2, Sparkles, X } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import ProductCard from './ProductsCrad';
import { cachedGet } from '../utils/apiClient';

const CategoryGrid = ({ initialCategories = [] }) => {
  const [fetchedCategories, setFetchedCategories] = useState([]);
  const categories = initialCategories.length > 0 ? initialCategories : fetchedCategories;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Inline Quick View state (horizontal product row below carousel)
  const [quickViewCategory, setQuickViewCategory] = useState(null);
  const [quickViewProducts, setQuickViewProducts] = useState([]);
  const [isQuickViewLoading, setIsQuickViewLoading] = useState(false);
  const quickViewCache = useRef({});
  const quickViewRef = useRef(null);

  const touchStartX = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (initialCategories.length > 0) return;
    let active = true;
    cachedGet('/categories', 120_000)
      .then((res) => {
        if (!active) return;
        if (res?.success && Array.isArray(res.data)) {
          setFetchedCategories(res.data);
        }
      })
      .catch((error) => {
        console.error('Failed to fetch categories:', error);
      });
    return () => {
      active = false;
    };
  }, [initialCategories.length]);

  const total = categories.length;

  const handlePrev = useCallback(() => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const handleNext = useCallback(() => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  useEffect(() => {
    if (total <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 5000);
    return () => clearInterval(timer);
  }, [total, isPaused]);

  const handleExploreClick = (categoryId) => {
    navigate(`/category/${categoryId}`);
  };

  const handleQuickViewClick = async (cat) => {
    const catId = cat.id || cat._id;
    if (!catId) return;

    // Toggle off if clicking the same active quick view category
    if (quickViewCategory && (quickViewCategory.id || quickViewCategory._id) === catId) {
      setQuickViewCategory(null);
      return;
    }

    setQuickViewCategory(cat);

    setTimeout(() => {
      quickViewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);

    if (quickViewCache.current[catId]) {
      setQuickViewProducts(quickViewCache.current[catId]);
      return;
    }

    setIsQuickViewLoading(true);
    try {
      const res = await cachedGet(`/categories/${catId}/products`, 60_000);
      const raw = res?.products || res?.data || [];
      const mapped = raw.map((item) => ({
        id: item.id || item._id,
        title: item.title || item.name,
        description: item.description,
        price: item.finalPrice || item.price,
        oldPrice: item.price || item.oldPrice,
        productImg: item.productImg,
        images: item.images,
        badge: item.badge || (item.Discount ? `${item.Discount}% OFF` : null),
        categoryName: cat.name,
      }));
      quickViewCache.current[catId] = mapped;
      setQuickViewProducts(mapped);
    } catch (err) {
      console.error('Failed to load category quick view:', err);
      setQuickViewProducts([]);
    } finally {
      setIsQuickViewLoading(false);
    }
  };

  const getOffset = (index) => {
    if (total === 0) return 0;
    let diff = index - activeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 40) {
      if (delta < 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  };

  if (total === 0) return null;

  const activeCategory = categories[activeIndex] || categories[0];

  return (
    <section id="categories" className="py-12 w-full px-4 sm:px-6 lg:px-10">
      <div
        className="relative py-4 sm:py-6"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') handlePrev();
          if (e.key === 'ArrowRight') handleNext();
        }}
      >
        {/* Header */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8 sm:mb-10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-orange-500">
              Curated Collections
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Shop by Categories
            </h2>
          </div>
          <Link
            to="/new-arrivals"
            className="text-xs font-bold text-gray-500 hover:text-orange-500 inline-flex items-center gap-1.5 transition-colors"
          >
            Explore New Arrivals <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 3D Coverflow Stage */}
        <div
          className="relative mx-auto h-[460px] sm:h-[510px] w-full max-w-6xl flex items-center justify-center select-none overflow-hidden"
          style={{ perspective: '1300px' }}
        >
          {categories.map((cat, idx) => {
            const offset = getOffset(idx);
            const isCenter = offset === 0;
            const isLeft = offset === -1;
            const isRight = offset === 1;
            const isVisible = isCenter || isLeft || isRight;
            const isQuickViewOpen =
              quickViewCategory && (quickViewCategory.id || quickViewCategory._id) === (cat.id || cat._id);

            let transform = 'translateX(0%) scale(0.72) rotateY(0deg)';
            let zIndex = 5;
            let opacity = 0;

            if (isCenter) {
              transform = 'translateX(0%) scale(1) rotateY(0deg)';
              zIndex = 30;
              opacity = 1;
            } else if (isLeft) {
              transform = 'translateX(-118%) scale(0.9) rotateY(16deg)';
              zIndex = 20;
              opacity = 0.78;
            } else if (isRight) {
              transform = 'translateX(118%) scale(0.9) rotateY(-16deg)';
              zIndex = 20;
              opacity = 0.78;
            }

            return (
              <div
                key={cat.id || idx}
                role="button"
                tabIndex={isVisible ? 0 : -1}
                aria-label={`${cat.name} category`}
                onClick={() => {
                  if (isCenter) {
                    handleExploreClick(cat.id);
                  } else {
                    setActiveIndex(idx);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isCenter) handleExploreClick(cat.id);
                    else setActiveIndex(idx);
                  }
                }}
                style={{
                  transform,
                  zIndex,
                  opacity,
                  transformStyle: 'preserve-3d',
                  transition: 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1), opacity 450ms ease',
                }}
                className={`absolute w-[258px] sm:w-[300px] rounded-[24px] p-3.5 bg-white dark:bg-[#240913] border ${
                  isCenter
                    ? 'border-orange-300/70 dark:border-[#e0a458]/35 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.22)] dark:shadow-[0_28px_70px_-12px_rgba(0,0,0,0.9)] cursor-pointer'
                    : 'border-gray-200 dark:border-white/10 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.16)] dark:shadow-[0_18px_40px_-12px_rgba(0,0,0,0.75)] cursor-pointer hover:opacity-85'
                } ${!isVisible ? 'pointer-events-none' : ''} focus:outline-none focus:ring-2 focus:ring-[#e0a458]`}
              >
                {/* Portrait Image */}
                <div className="relative aspect-[3/3.6] w-full rounded-[16px] overflow-hidden bg-gray-100 dark:bg-[#24171b]">
                  <img
                    src={cat.CategoryImg || '/logo.jpg'}
                    alt={cat.name}
                    className={`w-full h-full object-cover transition-transform duration-700 ${
                      isCenter ? 'scale-100 hover:scale-105' : 'scale-100 brightness-90 dark:brightness-75'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/25 dark:from-[#1b1114]/65 via-transparent to-transparent" />
                </div>

                {/* Card Details */}
                <div className="pt-4 pb-1.5 px-1 text-center">
                  <h3
                    className="text-lg sm:text-[21px] font-semibold text-gray-900 dark:text-[#f7f2ec] truncate tracking-wide"
                    style={{ fontFamily: "'Playfair Display', serif" }}
                  >
                    {cat.name}
                  </h3>
                  <p className="text-xs text-orange-600 dark:text-[#e0a458] font-medium mt-1 truncate">
                    {cat.description || 'Signature Sha Ahm Collection'}
                  </p>

                  {/* Two Pill Action Buttons */}
                  <div className="mt-4 flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleExploreClick(cat.id);
                      }}
                      className="flex-1 py-2.5 px-3 rounded-full bg-[#e0a458] hover:bg-[#eab56d] text-[#1a1012] text-xs font-bold transition-colors cursor-pointer"
                    >
                      Explore
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveIndex(idx);
                        handleQuickViewClick(cat);
                      }}
                      className={`flex-1 py-2.5 px-3 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        isQuickViewOpen
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'bg-transparent hover:bg-gray-100 dark:hover:bg-white/10 text-gray-800 dark:text-[#f3ece4] border-gray-300 dark:border-white/20'
                      }`}
                    >
                      Quick view
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Circular Prev / Next Controls */}
        <div className="relative z-10 mt-6 flex flex-col items-center gap-3">
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous category"
              className="w-11 h-11 rounded-full border border-gray-300 bg-white hover:bg-[#e0a458] hover:border-[#e0a458] hover:text-[#140d0f] text-gray-800 flex items-center justify-center shadow-sm transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next category"
              className="w-11 h-11 rounded-full border border-gray-300 bg-white hover:bg-[#e0a458] hover:border-[#e0a458] hover:text-[#140d0f] text-gray-800 flex items-center justify-center shadow-sm transition-all cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-gray-500 font-medium tracking-wide">
            {activeIndex + 1} / {total} · {activeCategory?.name}
          </p>
        </div>
      </div>

      {/* Inline Quick View Horizontal Row (matches Huge Discounts row) */}
      {quickViewCategory && (
        <div ref={quickViewRef} className="mt-10 pt-8 border-t border-gray-200 dark:border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 text-orange-500 font-extrabold text-xs uppercase tracking-wider mb-1">
                <Sparkles className="w-4 h-4" />
                Quick View
              </div>
              <h3 className="text-2xl font-black text-gray-900">
                {quickViewCategory.name} Collection
              </h3>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleExploreClick(quickViewCategory.id || quickViewCategory._id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e0a458] hover:bg-[#eab56d] text-[#1a1012] text-xs font-bold transition-colors cursor-pointer"
              >
                Explore All <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Close quick view"
                onClick={() => setQuickViewCategory(null)}
                className="p-2 rounded-full border border-gray-200 hover:bg-gray-100 text-gray-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {isQuickViewLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-gray-500">
              <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
              Loading {quickViewCategory.name} dresses...
            </div>
          ) : quickViewProducts.length > 0 ? (
            <div className="flex overflow-x-auto gap-4 pb-4 no-scrollbar scroll-smooth">
              {quickViewProducts.map((product) => (
                <div key={product.id} className="w-52 shrink-0">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-gray-500">
              No products found in {quickViewCategory.name} yet.
            </p>
          )}
        </div>
      )}
    </section>
  );
};

export default CategoryGrid;
