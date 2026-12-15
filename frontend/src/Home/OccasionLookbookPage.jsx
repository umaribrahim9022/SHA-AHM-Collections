import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { cachedGet } from '../utils/apiClient';
import { ArrowLeft, Sparkles, Search, SlidersHorizontal, X } from 'lucide-react';
import Navbar from './NavBar';
import Footer from './Footer';
import ProductCard from './ProductsCrad';
import ProductSkeletonGrid from '../Components/ProductSkeletonGrid';
import SortDropdown from './SortDropdown';
import GridViewToggle from './GridViewToggle';
import { sortProductList, getGridColsClass } from './sortUtils';
import { OCCASION_LOOKS, matchProductsForOccasion } from './ShopByOccasionLookbook';

const getEffectivePrice = (prod) => {
  if (prod.finalPrice != null) return Number(prod.finalPrice);
  const price = Number(prod.price) || 0;
  const discount = Number(prod.Discount) || 0;
  return discount > 0 ? price * (1 - discount / 100) : price;
};

const OccasionLookbookPage = () => {
  const { occasionId = 'eid' } = useParams();
  const navigate = useNavigate();

  const activeOccasion = useMemo(
    () => OCCASION_LOOKS.find((o) => o.id === occasionId.toLowerCase()) || OCCASION_LOOKS[0],
    [occasionId]
  );

  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortOrder, setSortOrder] = useState('featured');
  const [gridCols, setGridCols] = useState(4);

  useEffect(() => {
    document.title = `${activeOccasion.name} Lookbook | ShaAhm Collections`;
  }, [activeOccasion.name]);

  useEffect(() => {
    let active = true;
    Promise.all([
      cachedGet('/guest/products', 60_000),
      cachedGet('/categories', 120_000),
    ])
      .then(([prodRes, catRes]) => {
        if (!active) return;
        const prods = prodRes?.data || prodRes?.products || (Array.isArray(prodRes) ? prodRes : []);
        const cats = catRes?.data || (Array.isArray(catRes) ? catRes : []);
        setAllProducts(prods);
        setCategories(cats);
      })
      .catch((err) => {
        console.error('Failed to load occasion lookbook:', err);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const occasionProducts = useMemo(
    () => matchProductsForOccasion(activeOccasion, allProducts, categories),
    [activeOccasion, allProducts, categories]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const min = minPrice !== '' ? Number(minPrice) : null;
    const max = maxPrice !== '' ? Number(maxPrice) : null;

    const filtered = occasionProducts.filter((prod) => {
      const title = (prod.title || prod.name || '').toLowerCase();
      const desc = (prod.description || '').toLowerCase();
      if (q && !title.includes(q) && !desc.includes(q)) return false;

      const price = getEffectivePrice(prod);
      if (min !== null && !Number.isNaN(min) && price < min) return false;
      if (max !== null && !Number.isNaN(max) && price > max) return false;
      return true;
    });

    return sortProductList(filtered, sortOrder, getEffectivePrice, searchQuery);
  }, [occasionProducts, searchQuery, minPrice, maxPrice, sortOrder]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || minPrice !== '' || maxPrice !== '' || sortOrder !== 'featured';

  const resetFilters = () => {
    setSearchQuery('');
    setMinPrice('');
    setMaxPrice('');
    setSortOrder('featured');
  };

  const heroImg = occasionProducts[0]?.productImg || activeOccasion.fallbackBannerImg;
  const ActiveIcon = activeOccasion.icon;

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans antialiased flex flex-col">
      <Navbar />

      {/* Occasion Editorial Hero Banner */}
      <section className="relative w-full overflow-hidden bg-black text-white">
        <img
          src={heroImg}
          alt={activeOccasion.name}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
        />
        <div className={`absolute inset-0 bg-gradient-to-r ${activeOccasion.accentGradient}`} />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white/85 hover:text-white bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-full backdrop-blur-xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </button>

            {/* Occasion Switcher Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {OCCASION_LOOKS.map((occ) => {
                const Icon = occ.icon;
                const isCurrent = occ.id === activeOccasion.id;
                return (
                  <Link
                    key={occ.id}
                    to={`/occasion/${occ.id}`}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
                      isCurrent
                        ? 'bg-orange-500 text-white border-orange-500 shadow-md'
                        : 'bg-black/40 text-white/80 border-white/20 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {occ.shortLabel}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="max-w-2xl space-y-3 pt-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest border ${activeOccasion.pillBg}`}
            >
              <ActiveIcon className="w-3.5 h-3.5" />
              {activeOccasion.badge} • {activeOccasion.eyebrow}
            </span>

            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-white"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              {activeOccasion.name}
            </h1>

            <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
              {activeOccasion.description}
            </p>

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-amber-200 backdrop-blur-xs">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{activeOccasion.stylingTip}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Products Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-6">
        {/* Filter Bar */}
        <div className="bg-[#FAF9F6] border border-gray-200 rounded-2xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search inside ${activeOccasion.shortLabel} Lookbook...`}
              className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min Rs."
                className="w-24 px-2.5 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
              <span>–</span>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max Rs."
                className="w-24 px-2.5 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>

            <SortDropdown value={sortOrder} onChange={setSortOrder} />
            <GridViewToggle value={gridCols} onChange={setGridCols} />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>
            Showing <strong className="text-gray-900">{filteredProducts.length}</strong> curated{' '}
            {activeOccasion.shortLabel} look{filteredProducts.length === 1 ? '' : 's'}
          </span>
        </div>

        {isLoading ? (
          <ProductSkeletonGrid count={8} />
        ) : (
          <div className={`grid ${getGridColsClass(gridCols)}`}>
            {filteredProducts.map((prod, idx) => (
              <ProductCard
                key={prod.id || prod._id || idx}
                product={{
                  ...prod,
                  badge: prod.badge || `${activeOccasion.shortLabel} Look`,
                }}
                cardStyle={gridCols === 6 ? 'default' : 'detailed'}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default OccasionLookbookPage;
