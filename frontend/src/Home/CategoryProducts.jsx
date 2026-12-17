import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, PackageX, Search, SlidersHorizontal, X } from 'lucide-react';
import { cachedGet } from '../utils/apiClient';
import Navbar from '../Home/NavBar';
import Footer from '../Home/Footer';
import ProductCard from '../Home/ProductsCrad';
import ProductSkeletonGrid from '../Components/ProductSkeletonGrid';
import SortDropdown from '../Home/SortDropdown';
import GridViewToggle from '../Home/GridViewToggle';
import { sortProductList, getGridColsClass } from '../Home/sortUtils';

const getEffectivePrice = (prod) => {
    if (prod.finalPrice != null) return Number(prod.finalPrice);
    const price = Number(prod.price) || 0;
    const discount = Number(prod.Discount) || 0;
    return discount > 0 ? price * (1 - discount / 100) : price;
};

const CategoryProducts = () => {
    const { categoryId } = useParams();
    const navigate = useNavigate();

    const [products, setProducts] = useState([]);
    const [categoryName, setCategoryName] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    // Filter & sort states
    const [searchQuery, setSearchQuery] = useState('');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [sortOrder, setSortOrder] = useState('featured');
    const [gridCols, setGridCols] = useState(4);

    useEffect(() => {
        const fetchCategoryProducts = async () => {
            try {
                setIsLoading(true);
                setError(null);
                setSearchQuery('');
                setMinPrice('');
                setMaxPrice('');
                setSortOrder('featured');

                const response = await cachedGet(`/categories/${categoryId}/products`, 60_000);
                if (response && response.success) {
                    const list = response.products || response.data || [];
                    setProducts(list);
                    if (response.category) {
                        const catTitle = `${response.category.name} | ShaAhm Collections`;
                        const catDesc = (
                          response.category.description ||
                          `Browse ${response.category.name} dresses at ShaAhm Collections.`
                        ).slice(0, 160);
                        const catImg = response.category.CategoryImg || list[0]?.productImg || '/logo.webp';

                        setCategoryName(response.category.name);
                        document.title = catTitle;

                        const ensureMeta = (attr, key, content) => {
                          let el = document.querySelector(`meta[${attr}="${key}"]`);
                          if (!el) {
                            el = document.createElement('meta');
                            el.setAttribute(attr, key);
                            document.head.appendChild(el);
                          }
                          el.setAttribute('content', String(content));
                        };
                        ensureMeta('name', 'description', catDesc);
                        ensureMeta('property', 'og:type', 'website');
                        ensureMeta('property', 'og:title', catTitle);
                        ensureMeta('property', 'og:description', catDesc);
                        ensureMeta('property', 'og:image', catImg);
                        ensureMeta('property', 'og:url', window.location.href);
                        ensureMeta('name', 'twitter:title', catTitle);
                        ensureMeta('name', 'twitter:description', catDesc);
                        ensureMeta('name', 'twitter:image', catImg);
                        ensureMeta('name', 'twitter:card', 'summary_large_image');
                    }
                } else {
                    setProducts([]);
                }
            } catch (err) {
                console.error('Error fetching category products:', err);
                setError('Failed to fetch products for this category.');
            } finally {
                setIsLoading(false);
            }
        };

        if (categoryId) {
            fetchCategoryProducts();
        }
    }, [categoryId]);

    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const min = minPrice !== '' ? Number(minPrice) : null;
        const max = maxPrice !== '' ? Number(maxPrice) : null;

        const filtered = products.filter((prod) => {
            const title = (prod.title || prod.name || '').toLowerCase();
            const desc = (prod.description || '').toLowerCase();
            if (q && !title.includes(q) && !desc.includes(q)) {
                return false;
            }
            const price = getEffectivePrice(prod);
            if (min !== null && !Number.isNaN(min) && price < min) return false;
            if (max !== null && !Number.isNaN(max) && price > max) return false;
            return true;
        });

        return sortProductList(filtered, sortOrder, getEffectivePrice, searchQuery);
    }, [products, searchQuery, minPrice, maxPrice, sortOrder]);

    const hasActiveFilters = searchQuery.trim() !== '' || minPrice !== '' || maxPrice !== '' || sortOrder !== 'featured';

    const resetFilters = () => {
        setSearchQuery('');
        setMinPrice('');
        setMaxPrice('');
        setSortOrder('featured');
    };

    return (
        <div className="min-h-screen w-full overflow-x-clip bg-white text-gray-900 font-sans antialiased flex flex-col justify-between">
            <Navbar />

            <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
                {/* Back navigation */}
                <button
                    onClick={() => navigate('/')}
                    className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-black mb-5 sm:mb-6 transition-colors cursor-pointer"
                >
                    <ArrowLeft className="w-4 h-4" /> Back to Home
                </button>

                {/* Category Title */}
                <div className="mb-6 border-b border-gray-100 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 capitalize break-words">
                            {categoryName || 'Category Products'}
                        </h1>
                        <p className="text-xs text-gray-400 mt-1">
                            Browse all available items in this category
                        </p>
                    </div>
                    {!isLoading && !error && (
                        <span className="text-xs font-semibold text-gray-500">
                            Showing {filteredProducts.length} of {products.length} products
                        </span>
                    )}
                </div>

                {/* Search & Price Min/Max Filter Bar */}
                {!isLoading && !error && products.length > 0 && (
                    <div className="mb-8 p-4 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col md:flex-row items-stretch md:items-center gap-3">
                        {/* Search Bar */}
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={`Search in ${categoryName || 'category'}...`}
                                className="w-full bg-white border border-gray-200 rounded-xl py-2.5 pl-10 pr-8 text-xs focus:outline-none focus:border-orange-500"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>

                        {/* Price Min / Max */}
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500 shrink-0">
                                <SlidersHorizontal className="w-3.5 h-3.5 text-orange-500" />
                                <span>Price:</span>
                            </div>
                            <input
                                type="number"
                                min="0"
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                                placeholder="Min Rs."
                                className="flex-1 min-w-0 sm:w-28 sm:flex-none bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500"
                            />
                            <span className="text-gray-400 text-xs">–</span>
                            <input
                                type="number"
                                min="0"
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                                placeholder="Max Rs."
                                className="flex-1 min-w-0 sm:w-28 sm:flex-none bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-orange-500"
                            />
                        </div>

                        {/* Sort Dropdown & Grid View Switcher */}
                        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2 sm:gap-3">
                            <SortDropdown
                                value={sortOrder}
                                onChange={setSortOrder}
                                itemCount={filteredProducts.length}
                            />
                            <div className="h-5 w-px bg-gray-200 hidden sm:block" />
                            <GridViewToggle value={gridCols} onChange={setGridCols} />
                        </div>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="px-4 py-2.5 rounded-xl bg-black text-white text-xs font-bold hover:bg-orange-500 transition-colors shrink-0 cursor-pointer"
                            >
                                Reset
                            </button>
                        )}
                    </div>
                )}

                {/* Content Section */}
                {isLoading ? (
                    <ProductSkeletonGrid cols={gridCols} count={8} />
                ) : error ? (
                    <div className="py-20 text-center text-red-500 font-semibold text-sm">
                        {error}
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="py-20 flex flex-col items-center justify-center text-center gap-3">
                        <PackageX className="w-12 h-12 text-gray-300" />
                        <h3 className="text-lg font-bold text-gray-700">No Products Found</h3>
                        <p className="text-xs text-gray-400">
                            {hasActiveFilters
                                ? 'No dresses match your search or price range.'
                                : 'There are currently no products listed under this category.'}
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="mt-1 px-5 py-2 rounded-xl bg-orange-500 text-white text-xs font-bold hover:bg-orange-600 transition-colors cursor-pointer"
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className={`grid ${getGridColsClass(gridCols)}`}>
                        {filteredProducts.map((prod) => (
                            <ProductCard key={prod.id || prod._id} product={prod} />
                        ))}
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default CategoryProducts;