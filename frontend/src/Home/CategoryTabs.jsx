import React, { useState } from 'react';
import ProductGrid from './ProductGrid';

const CategoryTabs = ({ categories, products }) => {
  const [activeCategory, setActiveCategory] = useState(categories[0]?.id);

  const visibleProducts = products.filter(
    (product) => product.categoryId === activeCategory
  );

  return (
    <section id="shop" className="w-full px-4 sm:px-6 lg:px-10 py-16">
      <div className="flex items-center gap-6 mb-8 border-b border-[#E5E7EB]">
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => setActiveCategory(category.id)}
            className={`pb-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              activeCategory === category.id
                ? 'text-[#111827] border-[#1677ff]'
                : 'text-[#6B7280] border-transparent hover:text-[#111827]'
            }`}
          >
            {category.name}
          </button>
        ))}
      </div>

      <ProductGrid products={visibleProducts} />
    </section>
  );
};

export default CategoryTabs;