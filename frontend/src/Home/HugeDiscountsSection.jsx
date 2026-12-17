import React, { useEffect, useMemo, useState } from 'react';
import { cachedGet } from '../utils/apiClient';
import { Sparkles, Flame } from 'lucide-react';
import ProductCard from './ProductsCrad';

const mapProducts = (items) =>
  items.map((item) => ({
    ...item,
    id: item.id || item._id,
    title: item.title || item.name,
    description: item.description,
    price: item.price,
    finalPrice: item.finalPrice,
    oldPrice: item.oldPrice || item.price,
    productImg: item.productImg,
    badge: item.badge || (item.Discount ? `${item.Discount}% OFF` : null),
    categoryName: item.category?.name,
  }));

const HugeDiscountsSection = ({ productsData = [], wishlist = [], onToggleWishlist }) => {
  const [fetchedProducts, setFetchedProducts] = useState([]);

  const hasPropData = Array.isArray(productsData) && productsData.length > 0;
  const discountedProducts = useMemo(
    () => (hasPropData ? mapProducts(productsData) : fetchedProducts),
    [hasPropData, productsData, fetchedProducts]
  );

  useEffect(() => {
    if (hasPropData) return;

    let cancelled = false;
    const fetchTopDiscounted = async () => {
      try {
        const data = await cachedGet('/products/top-discounted', 60_000);

        if (!cancelled && data && data.success) {
          const items = data.data || data.products || [];
          setFetchedProducts(mapProducts(items));
        }
      } catch (err) {
        console.error('Error fetching top discounted products:', err);
      }
    };

    fetchTopDiscounted();
    return () => {
      cancelled = true;
    };
  }, [hasPropData]);

  if (discountedProducts.length === 0) return null;

  return (
    <section id="huge-discounts" className="py-8 sm:py-12 w-full px-4 sm:px-6 lg:px-10 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
        <div>
          <div className="flex items-center gap-2 text-orange-500 font-extrabold text-xs uppercase tracking-wider mb-1">
            <Flame className="w-4 h-4 fill-orange-500" />
            Limited Time Offers
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 flex items-center gap-2">
            Huge Discounts <Sparkles className="w-5 h-5 text-amber-400 fill-amber-400" />
          </h2>
        </div>
      </div>

      {/* Horizontal Scroll Strip */}
      <div className="flex overflow-x-auto gap-3 sm:gap-4 pb-4 no-scrollbar scroll-smooth">
        {discountedProducts.map((product) => (
          <div key={product.id} className="w-[168px] sm:w-52 shrink-0">
            <ProductCard
              product={product}
              isWishlisted={wishlist.some((w) => w.id === product.id)}
              onToggleWishlist={onToggleWishlist}
            />
          </div>
        ))}
      </div>
    </section>
  );
};

export default HugeDiscountsSection;