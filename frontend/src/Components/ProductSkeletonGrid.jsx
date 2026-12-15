import React from 'react';
import { getGridColsClass } from '../Home/sortUtils';

const ProductSkeletonGrid = ({ cols = 4, count = 8 }) => {
  return (
    <div
      className={`grid ${getGridColsClass(cols)}`}
      aria-busy="true"
      aria-label="Loading products"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl overflow-hidden border border-gray-100 dark:border-white/10 bg-white dark:bg-[#240913] p-2.5 animate-pulse"
        >
          <div className="aspect-[3/4] w-full rounded-xl bg-gray-200 dark:bg-white/10" />
          <div className="pt-3 pb-1 px-1 space-y-2">
            <div className="h-3.5 w-3/4 rounded bg-gray-200 dark:bg-white/10" />
            <div className="h-3 w-1/2 rounded bg-gray-100 dark:bg-white/5" />
            <div className="flex items-center justify-between pt-1">
              <div className="h-4 w-20 rounded bg-gray-200 dark:bg-white/10" />
              <div className="h-7 w-7 rounded-full bg-gray-200 dark:bg-white/10" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ProductSkeletonGrid;

