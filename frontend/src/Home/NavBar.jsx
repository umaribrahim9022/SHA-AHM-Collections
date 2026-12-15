import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Search, ShoppingBag, User, Heart, Loader2, X, PackageX, Sun, Moon, ChevronDown, LayoutDashboard, Menu, Settings, Lock, Package, LogOut } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';
import CartDrawer from './Cartdrawer';
import WishlistDrawer from './WishlistDrawer';
import { AnnouncementBar } from './AnnouncementBar';
import { clearCredentials } from '../Slice/AuthSlice';
import { API_BASE, cachedGet } from '../utils/apiClient';

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const searchRef = useRef(null);
  const userMenuRef = useRef(null);
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const user = useSelector((state) => state.auth.user);
  const isAdmin = isAuthenticated && user?.role === 'Admin';

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [isCatDropdownOpen, setIsCatDropdownOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('shaahm-theme') === 'dark';
  });
  const [isScrolled, setIsScrolled] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 40
  );

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('shaahm-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    let active = true;
    cachedGet('/categories', 120_000)
      .then((res) => {
        if (active && res?.success) {
          setCategories(res.data || []);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch navbar categories:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  // Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const cartItems = useSelector((state) => state.cart.items);
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  const wishlistItems = useSelector((state) => state.cart.wishlistItems) || [];
  const wishlistCount = wishlistItems.length;

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (!value.trim()) {
      setSearchResults([]);
      setShowDropdown(false);
      setIsSearching(false);
    } else {
      setIsSearching(true);
      setShowDropdown(true);
    }
  };

  // 250ms Debounce Logic for cached REST API Search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await cachedGet(`/products/search?q=${encodeURIComponent(trimmed)}`, 30_000);

        if (cancelled) return;
        if (data && data.success) {
          setSearchResults(data.data || data.products || []);
        } else {
          setSearchResults([]);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Search API error:', error);
          setSearchResults([]);
        }
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowDropdown(false);
        setIsUserMenuOpen(false);
        setIsCatDropdownOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // FIXED: Accepts entire product object & passes it in router state
  const handleProductClick = (product) => {
    setShowDropdown(false);
    setSearchQuery('');

    // Determine valid ID (id or _id)
    const productId = product?.id || product?._id;

    if (!productId) {
      console.error("Product ID is missing on selected product:", product);
      return;
    }

    // Pass the full product object via state
    navigate(`/product/${productId}`, {
      state: { product }
    });
  };

  return (
    <>
      <AnnouncementBar />

      <header
        className={`sticky z-40 transition-all duration-300 ease-out ${
          isScrolled ? 'top-3 px-3 sm:px-6 lg:px-10 pointer-events-none' : 'top-0 px-0'
        }`}
      >
        <div
          className={`mx-auto flex items-center justify-between gap-3 sm:gap-4 transition-all duration-300 ease-out backdrop-blur-xl ${
            isScrolled
              ? 'pointer-events-auto max-w-7xl h-14 sm:h-16 px-3 sm:px-5 rounded-full bg-white/85 dark:bg-[#210d15]/85 border border-[#467286]/20 dark:border-[#d4af37]/25 shadow-[0_12px_36px_-10px_rgba(36,68,84,0.18)] dark:shadow-[0_14px_40px_-10px_rgba(0,0,0,0.65)]'
              : 'w-full max-w-full h-16 sm:h-[72px] px-4 sm:px-6 lg:px-10 rounded-none bg-white/90 dark:bg-[#19060d]/90 border-b border-gray-200/70 dark:border-white/10 shadow-none'
          }`}
        >

          <Link to="/" className="flex items-center gap-2 shrink-0 pl-0.5">
            <img src="/logo.jpg" alt="Sha Ahm Collections" className="h-9 w-9 rounded-full object-cover ring-1 ring-orange-300/50 dark:ring-[#d4af37]/40" />
            <span className="leading-tight">
              <span className="block text-base sm:text-lg font-medium tracking-wide text-gray-900 dark:text-[#f5ebe0]" style={{fontFamily:"'Playfair Display', serif"}}>Sha Ahm</span>
              <span className="block text-[9px] italic tracking-widest uppercase text-orange-600 dark:text-[#d4af37]">Collections</span>
            </span>
          </Link>

          <nav
            className={`hidden md:flex items-center transition-all duration-300 ${
              isScrolled
                ? 'gap-1 p-1 rounded-full bg-[#f6f1e2]/85 dark:bg-[#12060b]/70 border border-[#467286]/15 dark:border-[#9e8289]/20'
                : 'gap-2 lg:gap-4'
            }`}
          >
            <Link
              to="/"
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all duration-200 ${
                location.pathname === '/'
                  ? 'bg-[#467286] text-white dark:bg-[#d4af37] dark:text-[#12060b] font-semibold shadow-sm'
                  : 'text-gray-700 dark:text-[#dfc8d0] hover:bg-white/80 dark:hover:bg-[#2a111b] hover:text-[#467286] dark:hover:text-[#d4af37]'
              }`}
            >
              Home
            </Link>

            {/* Categories Hover Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setIsCatDropdownOpen(true)}
              onMouseLeave={() => setIsCatDropdownOpen(false)}
            >
              <a
                href="/#categories"
                className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all duration-200 ${
                  location.pathname.startsWith('/category')
                    ? 'bg-[#467286] text-white dark:bg-[#d4af37] dark:text-[#12060b] font-semibold shadow-sm'
                    : 'text-gray-700 dark:text-[#dfc8d0] hover:bg-white/80 dark:hover:bg-[#2a111b] hover:text-[#467286] dark:hover:text-[#d4af37]'
                }`}
              >
                Categories
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isCatDropdownOpen ? 'rotate-180' : ''}`} />
              </a>

              {isCatDropdownOpen && (
                <div className="absolute left-0 top-full pt-2 z-50">
                  <div className="w-56 bg-white dark:bg-[#210d15] border border-gray-100 dark:border-[#9e8289]/25 shadow-2xl rounded-2xl py-2">
                    {categories.length > 0 ? (
                      categories.map((cat) => (
                        <button
                          key={cat.id || cat._id}
                          type="button"
                          onClick={() => {
                            setIsCatDropdownOpen(false);
                            navigate(`/category/${cat.id || cat._id}`);
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs font-medium text-gray-700 dark:text-[#dfc8d0] hover:bg-orange-50/50 dark:hover:bg-[#2a111b] hover:text-orange-500 dark:hover:text-[#d4af37] transition-colors cursor-pointer"
                        >
                          <span className="truncate block">{cat.name || cat.Name}</span>
                        </button>
                      ))
                    ) : (
                      <span className="block px-4 py-2 text-xs text-gray-400">Loading categories...</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/discounts"
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all duration-200 ${
                location.pathname === '/discounts'
                  ? 'bg-[#467286] text-white dark:bg-[#d4af37] dark:text-[#12060b] font-semibold shadow-sm'
                  : 'text-gray-700 dark:text-[#dfc8d0] hover:bg-white/80 dark:hover:bg-[#2a111b] hover:text-[#467286] dark:hover:text-[#d4af37]'
              }`}
            >
              Discounts
            </Link>
            <Link
              to="/trending"
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all duration-200 ${
                location.pathname === '/trending'
                  ? 'bg-[#467286] text-white dark:bg-[#d4af37] dark:text-[#12060b] font-semibold shadow-sm'
                  : 'text-gray-700 dark:text-[#dfc8d0] hover:bg-white/80 dark:hover:bg-[#2a111b] hover:text-[#467286] dark:hover:text-[#d4af37]'
              }`}
            >
              Trending
            </Link>
            <Link
              to="/new-arrivals"
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all duration-200 ${
                location.pathname === '/new-arrivals'
                  ? 'bg-[#467286] text-white dark:bg-[#d4af37] dark:text-[#12060b] font-semibold shadow-sm'
                  : 'text-gray-700 dark:text-[#dfc8d0] hover:bg-white/80 dark:hover:bg-[#2a111b] hover:text-[#467286] dark:hover:text-[#d4af37]'
              }`}
            >
              New Arrivals
            </Link>
          </nav>

          {/* Search Section */}
          <div ref={searchRef} className="hidden lg:flex items-center flex-1 max-w-[230px] relative">
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => searchQuery.trim() && setShowDropdown(true)}
                placeholder="Search dresses..."
                className="w-full bg-[#f6f1e2]/70 dark:bg-[#12060b]/60 border border-[#467286]/20 dark:border-[#9e8289]/25 rounded-full py-1.5 pl-9 pr-8 text-xs focus:outline-none focus:border-[#467286] dark:focus:border-[#d4af37] transition-all"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />

              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchQuery('');
                    setShowDropdown(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Dropdown Results */}
            {showDropdown && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-100 shadow-2xl rounded-2xl overflow-hidden z-50">
                {isSearching ? (
                  <div className="py-8 flex flex-col items-center justify-center gap-2 text-gray-400">
                    <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
                    <span className="text-xs font-semibold">Searching products...</span>
                  </div>
                ) : searchResults.length > 0 ? (
                  <div>
                    <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                      Found {searchResults.length} Products
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
                      {searchResults.map((product, index) => (
                        <div
                          // FIXED: Guaranteed unique key for every search item
                          key={product.id || product._id || `search-item-${index}`}
                          // FIXED: Passes full product object
                          onClick={() => handleProductClick(product)}
                          className="p-3 flex items-center gap-3 hover:bg-orange-50/50 cursor-pointer transition-colors group"
                        >
                          <img
                            src={product.productImg || '/logo.jpg'}
                            alt={product.title || product.name}
                            className="w-10 h-10 object-cover rounded-lg bg-gray-100 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-gray-900 truncate group-hover:text-orange-500 transition-colors">
                              {product.title || product.name}
                            </h4>
                            <p className="text-[11px] font-black text-gray-900 mt-0.5">
                              Rs. {product.finalPrice || product.price}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="py-8 flex flex-col items-center justify-center gap-2 text-gray-400">
                    <PackageX className="w-6 h-6 text-gray-300" />
                    <span className="text-xs font-semibold">No products found</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light Mode' : 'Dark Mode'}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-700 cursor-pointer"
            >
              {isDark ? <Sun className="w-5 h-5 text-orange-400" /> : <Moon className="w-5 h-5" />}
            </button>

            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                aria-label="Account menu"
                aria-expanded={isUserMenuOpen}
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 hover:bg-gray-100 rounded-full transition-colors text-gray-700 cursor-pointer"
              >
                {isAuthenticated && user?.name ? (
                  <>
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#e0a458] to-orange-500 text-[#1a0a10] text-[11px] font-black flex items-center justify-center shadow-sm">
                      {user.name.trim().slice(0, 2).toUpperCase()}
                    </span>
                    <span className="hidden lg:inline text-xs font-bold max-w-[90px] truncate">
                      {user.name.split(' ')[0]}
                    </span>
                  </>
                ) : (
                  <User className="w-5 h-5" />
                )}
              </button>
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#240913] border border-gray-100 dark:border-white/10 shadow-2xl rounded-2xl py-2 z-50 overflow-hidden">
                  {isAuthenticated ? (
                    <>
                      {/* User Identity Header */}
                      <div className="px-4 py-3 border-b border-gray-100 dark:border-white/10">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#e0a458] to-orange-500 text-[#1a0a10] text-xs font-black flex items-center justify-center shrink-0">
                            {(user?.name || 'U').trim().slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-gray-900 dark:text-[#f5f0e8] truncate">
                              {user?.name || 'Customer'}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-white/60 truncate">
                              {user?.email || ''}
                            </p>
                          </div>
                        </div>
                        {user?.role && (
                          <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-orange-500/15 text-orange-500">
                            {user.role}
                          </span>
                        )}
                      </div>

                      <div className="py-1">
                        <Link
                          to="/profile"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 dark:text-[#f5f0e8] hover:bg-gray-50 dark:hover:bg-white/10"
                        >
                          <Settings className="w-3.5 h-3.5 text-orange-500" />
                          My Profile &amp; Edit Name
                        </Link>
                        <Link
                          to="/profile?tab=security"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 dark:text-[#f5f0e8] hover:bg-gray-50 dark:hover:bg-white/10"
                        >
                          <Lock className="w-3.5 h-3.5 text-orange-500" />
                          Change Password
                        </Link>
                        <Link
                          to="/profile?tab=orders"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 dark:text-[#f5f0e8] hover:bg-gray-50 dark:hover:bg-white/10"
                        >
                          <Package className="w-3.5 h-3.5 text-orange-500" />
                          My Orders
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/dashboard"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-orange-600 dark:text-[#e0a458] hover:bg-gray-50 dark:hover:bg-white/10"
                          >
                            <LayoutDashboard className="w-3.5 h-3.5" />
                            Admin Dashboard
                          </Link>
                        )}
                      </div>

                      <div className="border-t border-gray-100 dark:border-white/10 pt-1">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await axios.post(`${API_BASE}/auth/logout`, {}, { withCredentials: true });
                            } catch {
                              // Clear local state regardless
                            } finally {
                              dispatch(clearCredentials());
                              setIsUserMenuOpen(false);
                              toast.success('Logged out successfully.');
                              navigate('/');
                            }
                          }}
                          className="flex items-center gap-2.5 w-full text-left px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/15 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Logout
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="block px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-[#f5f0e8] hover:bg-gray-50 dark:hover:bg-white/10"
                      >
                        Sign In
                      </Link>
                      <Link
                        to="/signup"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="block px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-[#f5f0e8] hover:bg-gray-50 dark:hover:bg-white/10"
                      >
                        Create Account
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label={`Open wishlist (${wishlistCount} items)`}
              onClick={() => setIsWishlistOpen(true)}
              className="relative p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-700"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-label={`Open shopping bag (${cartCount} items)`}
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-700"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-black text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            {isAdmin && (
              <Link
                to="/dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition-all"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>
            )}

            <button
              type="button"
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-700 cursor-pointer"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div
            className={
              isScrolled
                ? 'pointer-events-auto md:hidden mx-auto max-w-7xl mt-2.5 rounded-3xl border border-[#467286]/20 dark:border-[#d4af37]/25 bg-white/95 dark:bg-[#210d15]/95 backdrop-blur-xl px-5 py-4 space-y-4 shadow-2xl'
                : 'md:hidden border-t border-gray-100 dark:border-white/10 bg-white dark:bg-[#210d15] px-6 py-4 space-y-4 shadow-xl'
            }
          >
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search dresses..."
                aria-label="Search products"
                className="w-full bg-gray-50 border border-gray-200 rounded-full py-2.5 pl-10 pr-8 text-xs focus:outline-none focus:border-orange-500"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchQuery('');
                    setShowDropdown(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {searchQuery.trim() && (
              <div className="bg-gray-50 rounded-xl border border-gray-100 overflow-hidden max-h-60 overflow-y-auto">
                {isSearching ? (
                  <div className="py-4 flex items-center justify-center gap-2 text-xs text-gray-500">
                    <Loader2 className="w-4 h-4 animate-spin text-orange-500" /> Searching...
                  </div>
                ) : searchResults.length > 0 ? (
                  searchResults.map((product, index) => (
                    <button
                      type="button"
                      key={product.id || product._id || `mobile-search-${index}`}
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        handleProductClick(product);
                      }}
                      className="w-full p-2.5 flex items-center gap-3 text-left hover:bg-orange-50/60 border-b border-gray-100 last:border-b-0"
                    >
                      <img
                        src={product.productImg || '/logo.jpg'}
                        alt={product.title || product.name}
                        className="w-9 h-9 object-cover rounded-lg shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-gray-900 truncate">{product.title || product.name}</p>
                        <p className="text-[11px] text-orange-600 font-bold">Rs. {product.finalPrice || product.price}</p>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="py-3 text-center text-xs text-gray-400">No products found</p>
                )}
              </div>
            )}

            <nav className="flex flex-col space-y-1 text-sm font-semibold text-gray-800">
              <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-orange-500">Home</Link>
              <Link to="/discounts" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-orange-500">Discounts</Link>
              <Link to="/trending" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-orange-500">Trending</Link>
              <Link to="/new-arrivals" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-orange-500">New Arrivals</Link>
              {categories.length > 0 && (
                <div className="pt-2 border-t border-gray-100">
                  <p className="text-[11px] uppercase tracking-wider text-gray-400 font-bold mb-1.5">Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat.id || cat._id}
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          navigate(`/category/${cat.id || cat._id}`);
                        }}
                        className="px-3 py-1.5 rounded-full bg-gray-100 hover:bg-orange-500 hover:text-white text-xs font-semibold text-gray-700 transition-colors"
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {isAdmin && (
                <Link
                  to="/dashboard"
                  className="mt-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-500 text-white text-xs font-bold"
                >
                  <LayoutDashboard className="w-4 h-4" /> Admin Dashboard
                </Link>
              )}
            </nav>
          </div>
        )}
      </header>

      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      <WishlistDrawer isOpen={isWishlistOpen} onClose={() => setIsWishlistOpen(false)} />
    </>
  );
};

export default Navbar;