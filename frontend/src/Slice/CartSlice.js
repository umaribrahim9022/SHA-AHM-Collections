import { createSlice } from '@reduxjs/toolkit';

// load whatever was saved last time, so the cart survives a refresh
const savedCart = localStorage.getItem('cart');
const savedWishlist = localStorage.getItem('user_wishlist');

const initialState = {
  items: savedCart ? JSON.parse(savedCart) : [],
  wishlistItems: savedWishlist ? JSON.parse(savedWishlist) : [],
};

const saveCart = (items) => {
  localStorage.setItem('cart', JSON.stringify(items));
};

const saveWishlist = (items) => {
  localStorage.setItem('user_wishlist', JSON.stringify(items));
};

const getItemKey = (item) => `${item.id}::${item.variant || ''}`;

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const product = action.payload;
      const incomingKey = getItemKey(product);
      const existing = state.items.find((item) => getItemKey(item) === incomingKey);

      if (existing) {
        existing.quantity += product.quantity || 1;
      } else {
        state.items.push({
          ...product,
          variant: product.variant || '',
          quantity: product.quantity || 1,
        });
      }

      saveCart(state.items);
    },

    removeFromCart: (state, action) => {
      const payload = action.payload;
      if (payload && typeof payload === 'object') {
        const targetKey = getItemKey(payload);
        state.items = state.items.filter((item) => getItemKey(item) !== targetKey);
      } else {
        state.items = state.items.filter((item) => item.id !== payload);
      }
      saveCart(state.items);
    },

    // Clears all items from cart and localStorage (called on checkout)
    clearCart: (state) => {
      state.items = [];
      saveCart([]);
    },

    toggleWishlist: (state, action) => {
      const product = action.payload;
      const existing = state.wishlistItems.find((item) => item.id === product.id);

      if (existing) {
        state.wishlistItems = state.wishlistItems.filter((item) => item.id !== product.id);
      } else {
        state.wishlistItems.push(product);
      }

      saveWishlist(state.wishlistItems);
    },

    removeFromWishlist: (state, action) => {
      const productId = action.payload;
      state.wishlistItems = state.wishlistItems.filter((item) => item.id !== productId);
      saveWishlist(state.wishlistItems);
    },

    updateQuantity: (state, action) => {
      const { id, variant, amount } = action.payload;
      const item =
        variant !== undefined
          ? state.items.find((i) => i.id === id && (i.variant || '') === (variant || ''))
          : state.items.find((i) => i.id === id);
      if (item) {
        item.quantity += amount;
        if (item.quantity <= 0) {
          const removeKey = getItemKey(item);
          state.items = state.items.filter((i) => getItemKey(i) !== removeKey);
        }
        saveCart(state.items);
      }
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  clearCart,
  toggleWishlist,
  removeFromWishlist,
  updateQuantity,
} = cartSlice.actions;

export default cartSlice.reducer;
