import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Heart, ShoppingBag } from 'lucide-react';
import { addToCart, toggleWishlist } from '../Slice/CartSlice';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { trackAddToCart } from '../utils/analytics';
import { optimizeImageUrl } from '../utils/imageOptimizer';
import { hasCustomSizePricing } from '../utils/sizeOptions';



const resolveCardPricing = (product) => {
  if (hasCustomSizePricing(product?.sizePricing)) {
    const validTiers = product.sizePricing.filter(
      (t) => Number(t?.finalPrice) > 0 || Number(t?.originalPrice) > 0
    );
    const picked =
      validTiers.length > 0
        ? validTiers.reduce((minTier, curr) => {
            const currPrice = Number(curr.finalPrice) || Number(curr.originalPrice) || 0;
            const minPrice = Number(minTier.finalPrice) || Number(minTier.originalPrice) || 0;
            return currPrice > 0 && currPrice < minPrice ? curr : minTier;
          }, validTiers[0])
        : product.sizePricing[0];

    const finalPrice = Math.round(Number(picked?.finalPrice) || Number(picked?.originalPrice) || 0);
    const orig = Math.round(Number(picked?.originalPrice) || 0);
    const strikePrice = orig > finalPrice ? orig : null;
    const offPct = strikePrice ? Math.round(((strikePrice - finalPrice) / strikePrice) * 100) : 0;
    return {
      finalPrice,
      strikePrice,
      badge: product.badge || (offPct > 0 ? `${offPct}% OFF` : null),
      hasSizeTiers: true,
    };
  }

  const basePrice = Number(product?.price) || 0;
  const discountPct = Number(product?.Discount) || 0;
  let finalPrice;
  let strikePrice;

  if (product?.finalPrice != null && Number(product.finalPrice) > 0) {
    finalPrice = Math.round(Number(product.finalPrice));
    const rawOld = Number(product?.oldPrice || product?.price) || 0;
    strikePrice = rawOld > finalPrice ? Math.round(rawOld) : null;
  } else if (discountPct > 0 && basePrice > 0) {
    finalPrice = Math.round(basePrice * (1 - discountPct / 100));
    strikePrice = Math.round(basePrice);
  } else {
    finalPrice = Math.round(basePrice);
    const rawOld = Number(product?.oldPrice) || 0;
    strikePrice = rawOld > finalPrice ? Math.round(rawOld) : null;
  }

  return {
    finalPrice,
    strikePrice,
    badge: product?.badge || (discountPct > 0 ? `${Math.round(discountPct)}% OFF` : null),
    hasSizeTiers: false,
  };
};

const ProductCard = ({ product, cardStyle = 'standard' }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const wishlistItems = useSelector((state) => state.cart.wishlistItems);
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);
  const isWishlisted = wishlistItems?.some((item) => item.id === product.id);
  const stockCount = typeof product.stock === 'number' ? product.stock : Number(product.stock ?? 100);
  const isOutOfStock = stockCount <= 0;
  const isLowStock = !isOutOfStock && stockCount <= 3;
  const pricing = resolveCardPricing(product);

  const handleCartAdd = (e) => {
    e.stopPropagation();
    if (isOutOfStock) {
      navigate(`/product/${product.id}`, { state: { product, openNotify: true } });
      return;
    }
    if (!isAuthenticated) {
      toast.error('Please login first to buy products.');
      navigate('/login');
      return;
    }
    const availableSizes = Array.isArray(product?.sizePricing)
      ? product.sizePricing.filter(
          (s) => s?.stock === undefined || s?.stock === null || s?.stock === '' || Number(s.stock) > 0
        )
      : [];
    if (availableSizes.length > 1) {
      toast.info('Please select your size first.');
      navigate(`/product/${product.id}`, { state: { product } });
      return;
    }
    const singleVariant =
      availableSizes.length === 1 ? `Size: ${availableSizes[0].label || availableSizes[0].code}` : undefined;
    dispatch(
      addToCart({
        id: product.id,
        title: product.title,
        price: pricing.finalPrice,
        productImg: product.productImg,
        ...(singleVariant ? { variant: singleVariant } : {}),
      })
    );
    trackAddToCart(product, 1);
    toast.success(singleVariant ? `Added to cart (${singleVariant})!` : 'Added to cart!');
  };

  const handleHeartCLick=(e)=>{
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.error('Please login first to add products to your favorites.');
      navigate('/login');
      return;
    }
    dispatch(toggleWishlist(product));
  }

  const handleCardClick = () => {
    navigate(`/product/${product.id}`, { state: { product } });
  };

  return (
    <div className="group relative bg-white border border-gray-100 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 hover:shadow-xl transition-all duration-300 flex flex-col justify-between min-w-0 overflow-hidden">
      <div
        role="button"
        tabIndex={0}
        onClick={handleCardClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCardClick();
          }
        }}
        className="cursor-pointer focus:outline-none"
      >
        {/* Top Badges & Image Container */}
        <div className="relative aspect-square bg-gray-50 rounded-xl overflow-hidden flex items-center justify-center mb-3">
          <div className="absolute top-2 left-2 flex flex-col items-start gap-1 z-10">
            {isOutOfStock ? (
              <span className="px-2 py-0.5 text-[9px] font-extrabold uppercase rounded-md bg-gray-900/90 text-white tracking-wide">
                Out of Stock
              </span>
            ) : (
              <>
                {pricing.badge && (
                  <span className={`px-2 py-0.5 text-[9px] font-extrabold uppercase rounded-md text-white ${
                    pricing.badge.includes('%') ? 'bg-orange-500' : 'bg-black'
                  }`}>
                    {pricing.badge}
                  </span>
                )}
                {isLowStock && (
                  <span className="px-2 py-0.5 text-[9px] font-extrabold rounded-md bg-red-600 text-white shadow-sm flex items-center gap-1 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    Only {stockCount} left in stock!
                  </span>
                )}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => handleHeartCLick(e)}
            aria-label={isWishlisted ? 'Remove from favorites' : 'Add to favorites'}
            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/80 backdrop-blur flex items-center justify-center shadow-sm hover:bg-white z-10 transition-colors cursor-pointer"
          >
            <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-orange-500 text-orange-500' : 'text-gray-400'}`} />
          </button>

          <img
            src={optimizeImageUrl(product.productImg, 500)}
            alt={product.title}
            width={400}
            height={400}
            loading="lazy"
            decoding="async"
            className={`w-full h-full object-cover transition-transform duration-300 ${
              isOutOfStock ? 'opacity-65 grayscale-[30%]' : 'group-hover:scale-105'
            }`}
          />

          {isOutOfStock ? (
            <button
              type="button"
              onClick={handleCartAdd}
              aria-label={`Notify me when ${product.title || 'product'} is back in stock`}
              className="absolute bottom-2 inset-x-2 py-1.5 px-2.5 rounded-lg bg-gray-900/95 hover:bg-orange-600 text-white text-[10px] font-bold tracking-wide flex items-center justify-center gap-1 shadow-lg transition-colors cursor-pointer"
            >
              Notify Me
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCartAdd}
              aria-label={`Add ${product.title || 'product'} to cart`}
              className="absolute bottom-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black text-white flex items-center justify-center shadow-lg hover:bg-orange-500 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}
        </div>

        {/* Info Area */}
        <h3 className="text-[11px] sm:text-xs font-bold text-gray-900 truncate mb-1">{product.title}</h3>
        
        {cardStyle === 'detailed' && product.description && (
          <p className="text-[11px] text-gray-400 line-clamp-2 mb-2">{product.description}</p>
        )}

        {/* Pricing */}
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mb-1.5 sm:mb-2">
          <span className="text-xs sm:text-sm font-black text-gray-900">
            {pricing.hasSizeTiers ? 'From ' : ''}Rs. {Number(pricing.finalPrice || 0).toLocaleString()}
          </span>
          {pricing.strikePrice && (
            <span className="text-[10px] sm:text-xs text-gray-400 line-through">
              Rs. {Number(pricing.strikePrice || 0).toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {/* Ratings */}
      {/* <div className="flex items-center gap-1 pt-2 border-t border-gray-50">
        <div className="flex text-amber-400">
          {[...Array(5)].map((_, idx) => (
            <Star key={idx} className="w-3 h-3 fill-amber-400" />
          ))}
        </div>
        <span className="text-[10px] text-gray-400 font-semibold">({product.reviews || 120})</span>
      </div> */}
    </div>
  );
};

export default ProductCard;