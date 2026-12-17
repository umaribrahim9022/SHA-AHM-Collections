import React, { useEffect } from 'react';
import { X, Trash2, ShoppingBag } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { addToCart, removeFromWishlist } from '../Slice/CartSlice';

const WishlistDrawer = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const wishlistItems = useSelector((state) => state.cart.wishlistItems) || [];
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);

  const handleMoveToCart = (item) => {
    if (!isAuthenticated) {
      toast.error('Please login first to add products to your cart.');
      onClose?.();
      navigate('/login');
      return;
    }
    dispatch(addToCart(item));
    dispatch(removeFromWishlist(item.id));
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/40 z-50 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        className={`fixed top-0 right-0 h-[100dvh] w-full max-w-sm bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 sm:px-5 border-b border-gray-100 shrink-0">
          <h2 className="text-base font-bold text-gray-900">Your Wishlist ({wishlistItems.length})</h2>
          <button type="button" onClick={onClose} aria-label="Close wishlist" className="p-1 hover:bg-gray-100 rounded-full cursor-pointer">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {wishlistItems.length === 0 ? (
            <p className="text-sm text-gray-500 text-center mt-10">Your wishlist is empty.</p>
          ) : (
            wishlistItems.map((item) => (
              <div key={item.id} className="flex gap-3 border-b border-gray-50 pb-3 items-center">
                <img
                  src={item.productImg}
                  alt={item.title}
                  className="w-16 h-16 object-cover rounded-xl bg-gray-50"
                />

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-900 truncate">{item.title}</p>
                  <p className="text-xs text-orange-500 font-bold mt-1">Rs. {Number(item.price || 0).toLocaleString()}</p>
                </div>

                <div className="flex gap-1">
                  <button
                    onClick={() => handleMoveToCart(item)}
                    className="p-2 text-xs font-semibold text-white bg-black rounded-lg hover:bg-gray-800"
                    title="Move to Cart"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch(removeFromWishlist(item.id))}
                    aria-label="Remove from wishlist"
                    className="p-2 text-gray-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </>
  );
};

export default WishlistDrawer;