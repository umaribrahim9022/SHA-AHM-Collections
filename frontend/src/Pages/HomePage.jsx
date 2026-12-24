import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { cachedGet, primeCache } from '../utils/apiClient';
import Navbar from '../Home/NavBar';
import Hero from '../Home/Hero';
import FashionMarquee from '../Home/FashionMarquee';
import FeatureBar from '../Home/FeatureBar';
import CategoryGrid from '../Home/CategoryGrid';
import ProductCard from '../Home/ProductsCrad';
import GridViewToggle from '../Home/GridViewToggle';
import { getGridColsClass } from '../Home/sortUtils';
import { getRecentlyViewed } from '../utils/recentlyViewed';

const BridalScrollShowcase = lazy(() => import('../Home/BridalScrollShowcase'));
const ShopByOccasionLookbook = lazy(() => import('../Home/ShopByOccasionLookbook'));
const HugeDiscountsSection = lazy(() => import('../Home/HugeDiscountsSection'));
const PromoBanners = lazy(() => import('../Home/PromoBanners'));
const Footer = lazy(() => import('../Home/Footer'));
const DiscountPopup = lazy(() => import('../Home/DiscountPopup'));
const ChatBotModal = lazy(() => import('../Home/ChatModal'));


const HomePage = () => {
  const [categories, setCategories] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [discountedProducts, setDiscountedProducts] = useState([]);
  const [bestSellersCols, setBestSellersCols] = useState(4);
  const [recentlyViewed, setRecentlyViewed] = useState(() => getRecentlyViewed().slice(0, 8));

  useEffect(() => {
    let active = true;
    cachedGet('/storefront/home', 60_000)
      .then((res) => {
        if (!active || !res?.success || !res?.data) return;
        const {
          categories: cats = [],
          newArrivals: arrivals = [],
          trending = [],
          topDiscounted = [],
        } = res.data;
        setCategories(cats);
        setNewArrivals(arrivals);
        setBestSellers(trending);
        setDiscountedProducts(topDiscounted);

        const freshMap = new Map();
        for (const p of [...arrivals, ...trending, ...topDiscounted]) {
          const pid = p?.id || p?._id;
          if (pid) freshMap.set(pid, p);
        }
        if (freshMap.size > 0) {
          setRecentlyViewed((prev) =>
            prev.map((item) => {
              const pid = item?.id || item?._id;
              return pid && freshMap.has(pid) ? { ...item, ...freshMap.get(pid) } : item;
            })
          );
        }

        primeCache('/categories', { success: true, data: cats }, 120_000);
        primeCache('/products/new-arrivals', { success: true, data: arrivals }, 60_000);
        primeCache('/products/trending', { success: true, data: trending }, 60_000);
        primeCache('/products/top-discounted', { success: true, data: topDiscounted }, 60_000);
      })
      .catch((error) => {
        console.error('Failed to fetch storefront home data:', error);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-gray-900 font-sans antialiased">
      <Suspense fallback={null}>
        <ChatBotModal />
        <DiscountPopup />
      </Suspense>
      <Navbar />

      <main>
        <Hero />
        <Suspense fallback={<div className="h-[60vh] bg-[#f7ece4]" />}>
          <BridalScrollShowcase />
        </Suspense>
        <FashionMarquee />
        <FeatureBar />
        <CategoryGrid initialCategories={categories} />
        <Suspense fallback={null}>
          <ShopByOccasionLookbook
            products={[...newArrivals, ...bestSellers, ...discountedProducts]}
            categories={categories}
          />
        </Suspense>

        {/* Section: New Arrivals (Horizontal Scroll) */}
        <section id="new-arrivals" className="py-8 sm:py-12 w-full px-4 sm:px-6 lg:px-10 overflow-hidden">
          <div className="flex items-center justify-between gap-2 mb-6 sm:mb-8">
            <h2 className="text-lg sm:text-xl font-bold">New Arrivals</h2>
            <span className="text-[11px] sm:text-xs font-semibold text-gray-400 shrink-0">Scroll right →</span>
          </div>

          <div className="flex overflow-x-auto gap-3 sm:gap-4 pb-4 no-scrollbar scroll-smooth">
            {newArrivals.map((prod) => (
              <div key={prod.id || prod._id} className="w-[168px] sm:w-52 shrink-0">
                <ProductCard product={prod} />
              </div>
            ))}
          </div>
        </section>

        {/* Section: Huge Discounts (Receives parent products data) */}
        <Suspense fallback={null}>
          <HugeDiscountsSection productsData={discountedProducts} />
        </Suspense>

        {/* Section: Mega Discounts (Left-to-Right Marquee) */}
        {discountedProducts.length > 0 && (() => {
          const repeatCount = Math.max(1, Math.ceil(6 / discountedProducts.length));
          const baseTrack = Array.from({ length: repeatCount }, () => discountedProducts).flat();
          const marqueeItems = [...baseTrack, ...baseTrack];
          return (
            <section id="discounts" className="py-8 sm:py-12 w-full px-4 sm:px-6 lg:px-10 bg-orange-50 mb-8 sm:mb-12 overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-6 sm:mb-8">
                <h2 className="text-lg sm:text-xl font-bold text-orange-600 flex items-center gap-2">
                  <span className="text-xl sm:text-2xl">🔥</span> Mega Discounts
                </h2>
                <span className="text-[11px] sm:text-xs font-semibold text-orange-500 hidden sm:inline">Auto-scrolling · Hover to pause</span>
              </div>

              <div className="overflow-hidden marquee-container pb-4">
                <div className="animate-marquee-ltr">
                  {marqueeItems.map((prod, idx) => (
                    <div key={`${prod.id || prod._id}-${idx}`} className="w-[168px] sm:w-52 shrink-0 pr-3 sm:pr-4">
                      <ProductCard
                        product={{
                          ...prod,
                          badge: prod.Discount ? `${prod.Discount}% OFF` : prod.badge,
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })()}

        {/* Section: Trending Now List */}
        <section id="trending" className="py-8 sm:py-12 w-full px-4 sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
            <div className="flex items-center gap-3">
              <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
                <span>Trending Now</span>
                {bestSellers.length > 0 && (
                  <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-semibold rounded-full bg-orange-100 text-orange-700 border border-orange-200">
                    {bestSellers.length}
                  </span>
                )}
              </h2>
              <Link
                to="/trending"
                className="text-xs font-bold text-orange-600 hover:text-orange-700 hover:underline transition-colors"
              >
                View All →
              </Link>
            </div>
            <GridViewToggle value={bestSellersCols} onChange={setBestSellersCols} />
          </div>
          <div className={`grid ${getGridColsClass(bestSellersCols)}`}>
            {bestSellers.map((prod) => (
              <ProductCard
                key={prod.id || prod._id}
                product={prod}
                cardStyle={bestSellersCols === 6 ? 'default' : 'detailed'}
              />
            ))}
          </div>
        </section>

        {/* Section: Recently Viewed Dresses */}
        {recentlyViewed.length > 0 && (
          <section className="py-8 sm:py-12 w-full px-4 sm:px-6 lg:px-10 border-t border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-6 sm:mb-8">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-orange-500 block">
                  Your Browsing History
                </span>
                <h2 className="text-lg sm:text-xl font-bold mt-0.5">Recently Viewed</h2>
              </div>
              <span className="text-[11px] sm:text-xs font-semibold text-gray-400 shrink-0">Scroll right →</span>
            </div>

            <div className="flex overflow-x-auto gap-3 sm:gap-4 pb-4 no-scrollbar scroll-smooth">
              {recentlyViewed.map((prod) => (
                <div key={prod.id || prod._id} className="w-[168px] sm:w-52 shrink-0">
                  <ProductCard product={prod} />
                </div>
              ))}
            </div>
          </section>
        )}

        <Suspense fallback={null}>
          <PromoBanners />
        </Suspense>
      </main>

      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </div>
  );
};

export default HomePage;