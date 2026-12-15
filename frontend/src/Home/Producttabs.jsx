import React, { useState } from 'react';
import ProductGrid from './ProductGrid';

// NOTE: the backend doesn't have a "best seller / new arrival" field yet,
// so these tabs are visual only for now and all show the same product list.
// Once the API supports it (e.g. a `tag` field on each product), filter here.
const tabs = ['Best Seller', 'New Arrivals', 'Most Popular'];

const ProductTabs = ({ products }) => {
  const [activeTab, setActiveTab] = useState(tabs[0]);

  return (
    <section id="shop" className="w-full px-4 sm:px-6 lg:px-10 py-16">
      <div className="flex items-center justify-center gap-8 mb-10">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`text-sm font-semibold transition-colors ${
              activeTab === tab ? 'text-[#111827]' : 'text-[#9CA3AF] hover:text-[#6B7280]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <ProductGrid products={products} />
    </section>
  );
};

export default ProductTabs;