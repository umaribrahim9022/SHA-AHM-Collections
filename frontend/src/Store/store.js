import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../Slice/AuthSlice.js';
import cartReducer from '../Slice/CartSlice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
  },
});