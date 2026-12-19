/* eslint-disable react-refresh/only-export-components */
import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import {
  Sparkles,
  ArrowRight,
  ShoppingBag,
  Eye,
  Heart,
  Crown,
  Sun,
  PartyPopper,
  MoonStar,
  Shirt,
} from 'lucide-react';
import { addToCart, toggleWishlist } from '../Slice/CartSlice';
import { optimizeImageUrl } from '../utils/imageOptimizer';

export const OCCASION_LOOKS = [
  {
    id: 'eid',
    name: 'Eid Luxury Edit',
    shortLabel: 'Eid',
    eyebrow: 'Chand Raat & Eid-ul-Fitr / Azha',
    headline: 'Graceful Silks & Hand-Embellished Eid Ensembles',
    description:
      'Luminous organza, tissue, and resham-embroidered three-piece suits crafted for festive family gatherings.',
    badge: 'EID COLLECTION',
    accentGradient: 'from-amber-950/90 via-orange-950/75 to-black/85',
    pillBg: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    ctaBg: 'bg-amber-500 hover:bg-amber-400 text-black',
    icon: MoonStar,
    fallbackBannerImg:
      'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=80',
    keywords: ['eid', 'luxury', 'organza', 'silk', 'fancy', 'embroid', 'formal', 'festive'],
    stylingTip: 'Pair with statement jhumkas & khussas for effortless Eid elegance.',
  },
  {
    id: 'bridal',
    name: 'Royal Bridal Couture',
    shortLabel: 'Bridal',
    eyebrow: 'Barat • Walima • Mehndi',
    headline: 'Heirloom Zardozi, Dabka & Gota Bridal Lehengas',
    description:
      'Hand-crafted bridal couture with intricate zardozi borders, heavy dupattas, and custom bridal fittings.',
    badge: 'BRIDAL COUTURE',
    accentGradient: 'from-rose-950/90 via-red-950/80 to-black/90',
    pillBg: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    ctaBg: 'bg-rose-500 hover:bg-rose-400 text-white',
    icon: Crown,
    fallbackBannerImg:
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1200&q=80',
    keywords: ['bridal', 'bride', 'lehenga', 'lehnga', 'walima', 'barat', 'mehndi', 'maxi', 'heavy'],
    stylingTip: 'Book a private bridal viewing at our Liberty 2 Mall Rawalpindi studio.',
  },
  {
    id: 'festive',
    name: 'Festive & Wedding Guest',
    shortLabel: 'Festive',
    eyebrow: 'Dholki • Engagement • Formal Dinners',
    headline: 'Statement Party Wear & Chiffon Formals',
    description:
      'Rich jewel tones, sequin work, and flowing silhouettes designed to turn heads at every wedding event.',
    badge: 'FESTIVE EDIT',
    accentGradient: 'from-purple-950/90 via-fuchsia-950/75 to-black/85',
    pillBg: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40',
    ctaBg: 'bg-orange-500 hover:bg-orange-400 text-white',
    icon: PartyPopper,
    fallbackBannerImg:
      'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=1200&q=80',
    keywords: ['festive', 'party', 'wedding', 'chiffon', 'formal', 'velvet', 'gharara', 'sharara', 'maxi'],
    stylingTip: 'Complete the look with an embroidered net dupatta & metallic clutch.',
  },
  {
    id: 'casual',
    name: 'Everyday Chic & Casual',
    shortLabel: 'Casual',
    eyebrow: 'University • Office • Daily Wear',
    headline: 'Effortless Pret, Co-ords & Minimalist Kurtas',
    description:
      'Breathable everyday cuts with delicate threadwork and modern tailoring for all-day comfort.',
    badge: 'DAILY PRET',
    accentGradient: 'from-slate-900/90 via-stone-900/80 to-black/85',
    pillBg: 'bg-orange-500/20 text-orange-200 border-orange-400/40',
    ctaBg: 'bg-white hover:bg-orange-500 text-black hover:text-white',
    icon: Shirt,
    fallbackBannerImg:
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80',
    keywords: ['casual', 'pret', 'kurta', 'kurti', 'daily', 'cotton', 'simple', 'printed', '2 piece'],
    stylingTip: 'Style with straight trousers and minimal block heels for crisp daytime polish.',
  },
  {
    id: 'lawn',
    name: 'Summer & Festive Lawn',
    shortLabel: 'Lawn',
    eyebrow: 'Unstitched & Stitched Lawn',
    headline: 'Airy Swiss & Digital Embroidered Lawn Suits',
    description:
      'Soft premium lawn paired with chiffon or organza dupattas — tailor it your way or pick ready-to-wear.',
    badge: 'LAWN SEASON',
    accentGradient: 'from-emerald-950/90 via-teal-950/75 to-black/85',
    pillBg: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    ctaBg: 'bg-emerald-500 hover:bg-emerald-400 text-black',
    icon: Sun,
    fallbackBannerImg:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80',
    keywords: ['lawn', 'summer', 'unstitched', 'swiss', 'cambric', 'printed', '3 piece', 'dupatta'],
    stylingTip: 'Available in both Unstitched fabric & Custom Stitched sizes (XS–XL).',
  },
];

const getFinalPrice = (product) => {
  const price = Number(product?.price) || 0;
  const discount = Number(product?.Discount) || 0;
  return discount > 0 ? Math.round(price * (1 - discount / 100)) : Math.round(price);
};

export const matchProductsForOccasion = (occasion, allProducts = [], categories = []) => {
  if (!occasion || !Array.isArray(allProducts) || allProducts.length === 0) return [];

  const keywords = occasion.keywords || [];
  const matchingCategoryIds = new Set(
    (categories || [])
      .filter((cat) => {
        const catName = String(cat?.name || '').toLowerCase();
        return keywords.some((kw) => catName.includes(kw));
      })
      .map((cat) => String(cat.id || cat._id))
  );

  const scored = allProducts
    .map((prod) => {
      const hay = `${prod.title || ''} ${prod.name || ''} ${prod.description || ''} ${
        prod.category?.name || ''
      }`.toLowerCase();
      let score = 0;
      if (matchingCategoryIds.has(String(prod.CategoryId || ''))) score += 5;
      keywords.forEach((kw) => {
        if (hay.includes(kw)) score += 2;
      });
      return { prod, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.prod);

  if (scored.length >= 3) return scored;

  // Fill remaining slots with curated catalog items so every occasion Lookbook feels rich
  const seen = new Set(scored.map((p) => p.id || p._id));
  const fallback = allProducts.filter((p) => !seen.has(p.id || p._id));
  return [...scored, ...fallback];
};

const ShopByOccasionLookbook = ({ products = [], categories = [] }) => {
  const [activeOccasionId, setActiveOccasionId] = useState('eid');
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const activeOccasion = useMemo(
    () => OCCASION_LOOKS.find((item) => item.id === activeOccasionId) || OCCASION_LOOKS[0],
    [activeOccasionId]
  );

  const matchedCategory = useMemo(() => {
    const keywords = activeOccasion.keywords || [];
    return (categories || []).find((cat) =>
      keywords.some((kw) => String(cat?.name || '').toLowerCase().includes(kw))
    );
  }, [activeOccasion, categories]);

  const lookProducts = useMemo(
    () => matchProductsForOccasion(activeOccasion, products, categories).slice(0, 4),
    [activeOccasion, products, categories]
  );

  const heroProduct = lookProducts[0] || null;
  const spotlightLooks = lookProducts.slice(0, 3);
  const bannerImage = heroProduct?.productImg || matchedCategory?.CategoryImg || activeOccasion.fallbackBannerImg;
  const ActiveIcon = activeOccasion.icon;

  const handleQuickAddLook = (e, prod) => {
    e.preventDefault();
    e.stopPropagation();
    const stock = typeof prod.stock === 'number' ? prod.stock : 100;
    if (stock <= 0) {
      toast.info('This dress is currently sold out. View details to set a restock alert.');
      navigate(`/product/${prod.id || prod._id}`, { state: { product: prod } });
      return;
    }
    const finalPrice = getFinalPrice(prod);
    dispatch(
      addToCart({
        id: prod.id || prod._id,
        title: prod.title || prod.name,
        price: finalPrice,
        productImg: prod.productImg,
        variant: 'Unstitched',
        quantity: 1,
      })
    );
    toast.success(`Added "${prod.title || prod.name}" to your bag!`);
  };

  const handleWishlist = (e, prod) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(toggleWishlist(prod));
    toast.success('Updated your wishlist!');
  };

  const occasionTargetUrl = matchedCategory
    ? `/category/${matchedCategory.id || matchedCategory._id}`
    : `/occasion/${activeOccasion.id}`;

  return (
    <section id="lookbook" className="py-10 sm:py-14 w-full px-4 sm:px-6 lg:px-10 bg-[#FAF9F6] border-y border-gray-200/70 overflow-x-clip">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-orange-600">
            <Sparkles className="w-3.5 h-3.5" /> Curated Editorial Lookbook
          </span>
          <h2
            className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            Shop by Occasion
          </h2>
          <p className="text-xs text-gray-500 mt-1 max-w-xl">
            Explore curated outfits styled for every Pakistani celebration — from Eid morning elegance to royal Barat couture and breezy everyday lawn.
          </p>
        </div>

        {/* Occasion Selector Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {OCCASION_LOOKS.map((occ) => {
            const Icon = occ.icon;
            const isActive = occ.id === activeOccasionId;
            return (
              <button
                key={occ.id}
                type="button"
                onClick={() => setActiveOccasionId(occ.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95 cursor-pointer border ${
                  isActive
                    ? 'bg-black text-white border-black shadow-md shadow-black/15 scale-[1.02]'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-orange-400 hover:text-orange-600'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-orange-400' : 'text-gray-400'}`} />
                {occ.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Lookbook: Left Dedicated Visual Banner + Right "Shop the Look" Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Dedicated Visual Editorial Banner */}
        <div className="lg:col-span-5 relative rounded-3xl overflow-hidden min-h-[340px] sm:min-h-[420px] flex flex-col justify-between p-4 sm:p-8 text-white shadow-xl group">
          <img
            src={optimizeImageUrl(bannerImage, 900)}
            alt={activeOccasion.name}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
          />
          <div className={`absolute inset-0 bg-gradient-to-t ${activeOccasion.accentGradient}`} />

          {/* Top Pill */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest border backdrop-blur-xs ${activeOccasion.pillBg}`}
            >
              <ActiveIcon className="w-3 h-3" />
              {activeOccasion.badge}
            </span>
            <span className="text-[11px] font-semibold text-white/80 bg-black/35 px-2.5 py-1 rounded-full backdrop-blur-xs">
              {activeOccasion.eyebrow}
            </span>
          </div>

          {/* Bottom Editorial Story & CTA */}
          <div className="relative z-10 space-y-4 mt-16">
            <div>
              <h3
                className="text-2xl sm:text-3xl font-bold leading-tight text-white"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                {activeOccasion.headline}
              </h3>
              <p className="text-xs text-white/85 mt-2 leading-relaxed">
                {activeOccasion.description}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs text-[11px] text-white/90">
              <span className="font-extrabold text-amber-300 uppercase tracking-wider mr-1.5">
                Stylist Note:
              </span>
              {activeOccasion.stylingTip}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={occasionTargetUrl}
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all shadow-lg ${activeOccasion.ctaBg}`}
              >
                Explore {activeOccasion.shortLabel} Edit
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={`/occasion/${activeOccasion.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl text-xs font-bold text-white bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-xs transition-colors"
              >
                Full Lookbook
              </Link>
            </div>
          </div>
        </div>

        {/* Right: "Shop the Look" Cards Grid */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
                Shop The Look • {activeOccasion.name}
              </span>
              <h3 className="text-base font-bold text-gray-900">
                Featured Outfits for {activeOccasion.shortLabel}
              </h3>
            </div>
            <Link
              to={`/occasion/${activeOccasion.id}`}
              className="text-xs font-bold text-orange-600 hover:text-orange-700 inline-flex items-center gap-1"
            >
              View All {activeOccasion.shortLabel} Looks <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {spotlightLooks.length === 0 ? (
            <div className="flex-1 rounded-3xl border border-dashed border-gray-300 bg-white p-8 flex flex-col items-center justify-center text-center">
              <p className="text-sm font-bold text-gray-800">
                New {activeOccasion.shortLabel} pieces arriving soon!
              </p>
              <p className="text-xs text-gray-500 mt-1 max-w-sm">
                Browse our full catalog or message us on WhatsApp (0337-1527111) for custom {activeOccasion.shortLabel} styling.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 flex-1">
              {spotlightLooks.map((prod, idx) => {
                const pid = prod.id || prod._id;
                const finalPrice = getFinalPrice(prod);
                const hasDiscount = Number(prod.Discount) > 0;
                const stockCount = typeof prod.stock === 'number' ? prod.stock : 100;

                return (
                  <div
                    key={pid || idx}
                    onClick={() => navigate(`/product/${pid}`, { state: { product: prod } })}
                    className="group bg-white rounded-2xl border border-gray-200/80 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
                  >
                    {/* Look Image + Hotspot Tag */}
                    <div className="relative aspect-[3/4] bg-gray-50 overflow-hidden">
                      <img
                        src={optimizeImageUrl(prod.productImg, 500)}
                        alt={prod.title || prod.name}
                        width={360}
                        height={480}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                      />

                      {/* Look # Badge */}
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/80 text-white text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-xs">
                        Look 0{idx + 1}
                      </span>

                      {hasDiscount && (
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold">
                          -{prod.Discount}%
                        </span>
                      )}

                      {/* Floating Quick Actions */}
                      <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => handleQuickAddLook(e, prod)}
                          className="flex-1 py-2 px-2.5 rounded-xl bg-black/90 hover:bg-orange-600 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          {stockCount <= 0 ? 'Sold Out' : 'Shop Look'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleWishlist(e, prod)}
                          title="Save to Wishlist"
                          className="p-2 rounded-xl bg-white/95 hover:bg-rose-50 text-gray-800 hover:text-rose-600 shadow-md transition-colors cursor-pointer"
                        >
                          <Heart className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Card Details */}
                    <div className="p-2.5 sm:p-3.5 space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-orange-600 block">
                        {prod.category?.name || activeOccasion.shortLabel}
                      </span>
                      <h4 className="text-[11px] sm:text-xs font-bold text-gray-900 line-clamp-1 group-hover:text-orange-600 transition-colors">
                        {prod.title || prod.name}
                      </h4>
                      <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5">
                        <div className="flex flex-wrap items-baseline gap-1 sm:gap-1.5">
                          <span className="text-xs sm:text-sm font-black text-gray-900">
                            Rs. {finalPrice.toLocaleString()}
                          </span>
                          {hasDiscount && (
                            <span className="text-[11px] text-gray-400 line-through">
                              Rs. {Math.round(prod.price).toLocaleString()}
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-500 group-hover:text-black">
                          <Eye className="w-3 h-3" /> Details
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom Quick Occasion Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
            {OCCASION_LOOKS.map((occ) => {
              const isSelected = occ.id === activeOccasionId;
              return (
                <button
                  key={occ.id}
                  type="button"
                  onClick={() => setActiveOccasionId(occ.id)}
                  className={`group relative overflow-hidden p-3 rounded-xl border text-left transition-all duration-300 hover:-translate-y-1 active:scale-[0.98] cursor-pointer ${
                    isSelected
                      ? 'border-[#e0a458] bg-orange-50 dark:bg-[#310e1b] shadow-md shadow-[#e0a458]/25 ring-1 ring-[#e0a458]/50'
                      : 'bg-white border-gray-200/80 hover:border-[#e0a458]/70 hover:shadow-md hover:shadow-[#e0a458]/15'
                  }`}
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-600 dark:text-[#e0a458] block">
                    {occ.shortLabel}
                  </span>
                  <span
                    className={`text-[11px] font-bold line-clamp-1 transition-colors duration-200 ${
                      isSelected
                        ? 'text-gray-900 dark:text-[#f7d79d]'
                        : 'text-gray-800 group-hover:text-orange-600 dark:group-hover:text-[#f3c57b]'
                    }`}
                  >
                    {occ.name}
                  </span>
                  {isSelected && (
                    <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-gradient-to-r from-[#e0a458] to-orange-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ShopByOccasionLookbook;
