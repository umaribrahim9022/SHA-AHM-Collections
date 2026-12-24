import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, ArrowUpRight, Eye, Loader2, Sparkles, X } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import ProductCard from './ProductsCrad';
import { cachedGet } from '../utils/apiClient';
import { optimizeImageUrl } from '../utils/imageOptimizer';

const MONOGRAM_THEMES = [
  'from-[#5c4028] via-[#382618] to-[#1c1817]',
  'from-[#755336] via-[#47311f] to-[#1c1817]',
  'from-[#78572a] via-[#453118] to-[#1c1817]',
  'from-[#3d2d2a] via-[#261c1a] to-[#1c1817]',
];

const isPlaceholderImage = (url) => {
  if (!url || typeof url !== 'string') return true;
  const lower = url.trim().toLowerCase();
  return (
    !lower ||
    lower.includes('placehold.co') ||
    lower.includes('placeholder') ||
    lower.startsWith('data:image/svg')
  );
};

const getCategoryName = (cat) => cat?.name || cat?.Name || 'Collection';

const getCategoryDescription = (cat) =>
  cat?.description ||
  cat?.Description ||
  'Explore handcrafted designer couture and seasonal silhouettes tailored for memorable occasions.';

const getCategoryImage = (cat) => {
  const raw = cat?.CategoryImg || cat?.categoryImg;
  if (!isPlaceholderImage(raw)) return raw;
  const lowerName = getCategoryName(cat).toLowerCase();
  if (lowerName.includes('silicon')) return '/categories/silicon-forms.webp';
  return null;
};

const CategoryGrid = ({ initialCategories = [] }) => {
  const [fetchedCategories, setFetchedCategories] = useState([]);
  const categories = initialCategories.length > 0 ? initialCategories : fetchedCategories;
  const [activeIdx, setActiveIdx] = useState(0);
  const safeActiveIdx = activeIdx < categories.length ? activeIdx : 0;
  const [failedImgIds, setFailedImgIds] = useState({});

  // Inline Quick View state (horizontal product row below accordion)
  const [quickViewCategory, setQuickViewCategory] = useState(null);
  const [quickViewProducts, setQuickViewProducts] = useState([]);
  const [isQuickViewLoading, setIsQuickViewLoading] = useState(false);
  const quickViewCache = useRef({});
  const quickViewRef = useRef(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (initialCategories.length > 0) return;

    let isMounted = true;
    const fetchCategories = async () => {
      try {
        const res = await cachedGet('/categories', 120_000);
        if (isMounted) {
          const list = Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res?.data?.data)
              ? res.data.data
              : Array.isArray(res?.data?.categories)
                ? res.data.categories
                : [];
          setFetchedCategories(list);
        }
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      }
    };

    fetchCategories();
    return () => {
      isMounted = false;
    };
  }, [initialCategories.length]);

  const handleExploreClick = (categoryId) => {
    if (!categoryId) return;
    navigate(`/category/${categoryId}`);
  };

  const handleQuickViewClick = async (cat) => {
    const catId = cat?.id || cat?._id;
    if (!catId) return;

    if ((quickViewCategory?.id || quickViewCategory?._id) === catId) {
      setQuickViewCategory(null);
      setQuickViewProducts([]);
      return;
    }

    setQuickViewCategory(cat);
    setTimeout(() => {
      quickViewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);

    if (quickViewCache.current[catId]) {
      setQuickViewProducts(quickViewCache.current[catId]);
      return;
    }

    setIsQuickViewLoading(true);
    try {
      const res = await cachedGet(`/categories/${catId}/products`, 60_000);
      const products = Array.isArray(res.data?.products)
        ? res.data.products
        : Array.isArray(res.data)
          ? res.data
          : [];
      quickViewCache.current[catId] = products;
      setQuickViewProducts(products);
    } catch (err) {
      console.error('Quick view category fetch error:', err);
      setQuickViewProducts([]);
    } finally {
      setIsQuickViewLoading(false);
    }
  };

  if (categories.length === 0) {
    return null;
  }

  const totalPad = String(categories.length).padStart(2, '0');

  const renderPanelBackground = (cat, idx, isActive) => {
    const catId = cat?.id || cat?._id || idx;
    const catName = getCategoryName(cat);
    const resolvedImg = getCategoryImage(cat);
    const hasRealImg = Boolean(resolvedImg) && !failedImgIds[catId];
    const initial = catName.trim().charAt(0).toUpperCase();
    const themeGrad = MONOGRAM_THEMES[idx % MONOGRAM_THEMES.length];

    if (hasRealImg) {
      return (
        <img
          src={optimizeImageUrl(resolvedImg, 1400)}
          alt={catName}
          loading="lazy"
          decoding="async"
          onError={() => setFailedImgIds((prev) => ({ ...prev, [catId]: true }))}
          className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
            isActive
              ? 'scale-105 brightness-95'
              : 'scale-100 brightness-60 group-hover:brightness-80'
          }`}
        />
      );
    }

    return (
      <div
        className={`absolute inset-0 bg-gradient-to-br ${themeGrad} flex items-center justify-center transition-all duration-700 ${
          isActive ? 'scale-105 brightness-100' : 'scale-100 brightness-75 group-hover:brightness-95'
        }`}
      >
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[#c99a4e]/15 blur-2xl pointer-events-none" />
        <span
          className={`font-serif font-bold select-none text-white/10 transition-all duration-700 ${
            isActive ? 'text-[11rem]' : 'text-6xl'
          }`}
        >
          {initial}
        </span>
      </div>
    );
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 overflow-x-clip">
      {/* Editorial Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#a67c52]">
              Curated Collections
            </span>
            <span className="inline-flex items-center justify-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-[#a67c52]/12 text-[#8b623b] border border-[#a67c52]/25">
              {categories.length}
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#1c1817] tracking-tight">
            Shop by Categories
          </h2>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden lg:inline-block text-xs text-[#85746e]">
            Hover or click any blade to inspect
          </span>
          <Link
            to="/new-arrivals"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#a67c52] hover:text-[#8b623b] transition-colors group"
          >
            <span>Explore New Arrivals</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      {/* Desktop: Interactive Expanding Runway Accordion */}
      <div className="hidden lg:flex h-[490px] w-full gap-2.5">
        {categories.map((cat, idx) => {
          const catId = cat.id || cat._id || idx;
          const isActive = idx === safeActiveIdx;
          const numStr = String(idx + 1).padStart(2, '0');

          return (
            <div
              key={catId}
              role="button"
              tabIndex={0}
              aria-expanded={isActive}
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => (isActive ? handleExploreClick(cat.id) : setActiveIdx(idx))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (isActive) {
                    handleExploreClick(cat.id);
                  } else {
                    setActiveIdx(idx);
                  }
                }
              }}
              className={`group relative overflow-hidden rounded-3xl border cursor-pointer transition-[flex-grow,border-color,box-shadow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive
                  ? 'flex-[3.5] border-[#a67c52] shadow-2xl shadow-[#a67c52]/25'
                  : 'flex-[0.55] hover:flex-[0.75] border-[#e5d2c5]'
              }`}
            >
              {renderPanelBackground(cat, idx, isActive)}

              {/* Gradient Scrim */}
              <div
                className={`absolute inset-0 transition-opacity duration-500 ${
                  isActive
                    ? 'bg-gradient-to-t from-[#1c1817]/95 via-[#1c1817]/35 to-[#1c1817]/20'
                    : 'bg-gradient-to-t from-[#1c1817]/90 via-[#1c1817]/50 to-[#1c1817]/40'
                }`}
              />

              {/* Expanded Overlay Content */}
              {isActive ? (
                <div className="relative z-10 h-full flex flex-col justify-between p-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold tracking-wider bg-black/40 backdrop-blur-md text-[#f7ece4] border border-white/15">
                      {numStr} / {totalPad}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-widest bg-[#a67c52]/85 backdrop-blur-md text-white border border-white/20">
                      <Sparkles className="w-3 h-3" />
                      Featured Category
                    </span>
                  </div>

                  <div className="max-w-lg">
                    <h3 className="text-3xl font-serif font-bold text-white mb-2 tracking-tight drop-shadow">
                      {getCategoryName(cat)}
                    </h3>
                    <p className="text-sm text-white/80 line-clamp-2 mb-5 leading-relaxed">
                      {getCategoryDescription(cat)}
                    </p>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExploreClick(cat.id);
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-[#f7ece4] text-[#1c1817] hover:bg-[#fffdfb] shadow-lg transition-all duration-300 cursor-pointer"
                      >
                        <span>Explore Collection</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickViewClick(cat);
                        }}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold backdrop-blur-md border transition-all duration-300 cursor-pointer ${
                          (quickViewCategory?.id || quickViewCategory?._id) === catId
                            ? 'bg-[#a67c52] text-white border-[#c99a4e]'
                            : 'bg-white/15 hover:bg-white/25 text-white border-white/25'
                        }`}
                      >
                        <Eye className="w-4 h-4" />
                        <span>Quick view</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Collapsed Vertical Blade Content */
                <div className="relative z-10 h-full flex flex-col items-center justify-between py-6 px-2">
                  <span className="text-xs font-bold tracking-widest text-white/75">
                    {numStr}
                  </span>

                  <span className="[writing-mode:vertical-rl] rotate-180 font-serif text-sm font-semibold tracking-widest uppercase text-white/85 whitespace-nowrap">
                    {getCategoryName(cat)}
                  </span>

                  <span className="w-1.5 h-1.5 rounded-full bg-[#c99a4e]/85 group-hover:scale-150 transition-transform" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile / Tablet: Interactive Vertical Runway Accordion */}
      <div className="flex flex-col gap-3 lg:hidden">
        {categories.map((cat, idx) => {
          const catId = cat.id || cat._id || idx;
          const isActive = idx === safeActiveIdx;
          const numStr = String(idx + 1).padStart(2, '0');

          if (isActive) {
            return (
              <div
                key={catId}
                className="relative h-[300px] sm:h-[340px] w-full overflow-hidden rounded-3xl border border-[#a67c52] shadow-xl transition-all duration-500"
              >
                {renderPanelBackground(cat, idx, true)}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1c1817]/95 via-[#1c1817]/40 to-[#1c1817]/20" />

                <div className="relative z-10 h-full flex flex-col justify-between p-5">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/40 backdrop-blur-md text-[#f7ece4] border border-white/15">
                      {numStr} / {totalPad}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#a67c52]/90 text-white">
                      <Sparkles className="w-3 h-3" />
                      Featured
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl sm:text-2xl font-serif font-bold text-white mb-1.5">
                      {getCategoryName(cat)}
                    </h3>
                    <p className="text-xs text-white/80 line-clamp-2 mb-4">
                      {getCategoryDescription(cat)}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExploreClick(cat.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#f7ece4] text-[#1c1817] hover:bg-[#fffdfb] transition-colors"
                      >
                        <span>Explore</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickViewClick(cat);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-white/15 backdrop-blur-md text-white border border-white/25 hover:bg-white/25 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Quick view</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <button
              key={catId}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className="group relative h-16 w-full overflow-hidden rounded-2xl border border-[#e5d2c5] flex items-center justify-between px-5 text-left transition-all duration-300 hover:border-[#a67c52] cursor-pointer"
            >
              {renderPanelBackground(cat, idx, false)}
              <div className="absolute inset-0 bg-[#1c1817]/75 group-hover:bg-[#1c1817]/60 transition-colors" />

              <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                <span className="text-xs font-bold tracking-widest text-[#c99a4e] shrink-0">
                  {numStr}
                </span>
                <span className="font-serif text-sm sm:text-base font-semibold text-white truncate">
                  {getCategoryName(cat)}
                </span>
              </div>

              <ArrowUpRight className="relative z-10 w-4 h-4 text-white/75 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </button>
          );
        })}
      </div>

      {/* Inline Quick View Horizontal Product Strip */}
      {quickViewCategory && (
        <div
          ref={quickViewRef}
          className="mt-6 sm:mt-8 rounded-3xl border border-[#e5d2c5] bg-[#fffdfb] p-4 sm:p-7 shadow-lg transition-all duration-300"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#a67c52]">
                Quick Preview
              </span>
              <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#1c1817]">
                {getCategoryName(quickViewCategory)}
              </h3>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleExploreClick(quickViewCategory.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-[#a67c52] hover:bg-[#8b623b] text-white transition-colors cursor-pointer"
              >
                <span>View Full Collection</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Close quick view"
                onClick={() => {
                  setQuickViewCategory(null);
                  setQuickViewProducts([]);
                }}
                className="p-2 rounded-full border border-[#e5d2c5] text-[#524440] hover:bg-[#f2e4da] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {isQuickViewLoading ? (
            <div className="flex items-center justify-center py-12 gap-3 text-sm text-[#a67c52]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Loading {getCategoryName(quickViewCategory)} collection...</span>
            </div>
          ) : quickViewProducts.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#85746e]">
              No products currently listed in {getCategoryName(quickViewCategory)}.
            </div>
          ) : (
            <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar">
              {quickViewProducts.map((product) => (
                <div
                  key={product.id || product._id}
                  className="w-[168px] sm:min-w-[240px] sm:max-w-[260px] shrink-0 snap-start"
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default CategoryGrid;
