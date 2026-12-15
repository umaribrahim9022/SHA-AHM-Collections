import { createSlice } from "@reduxjs/toolkit";

// Get user from sessionStorage when app starts
const savedUser = sessionStorage.getItem("user");

let parsedUser = null;

try {
  parsedUser = savedUser ? JSON.parse(savedUser) : null;
} catch {
  console.error("Invalid user data in sessionStorage");
  sessionStorage.removeItem("user");
}

const initialState = {
  user: parsedUser,
  isAuthenticated: !!parsedUser,
};

const authSlice = createSlice({
  name: "auth",

  initialState,

  reducers: {
    // Call after successful login / OTP verification
    setCredentials: (state, action) => {
      const { user } = action.payload;

      // Update Redux
      state.user = user;
      state.isAuthenticated = true;

      // Save user information for this browser session
      sessionStorage.setItem("user", JSON.stringify(user));
    },

    // Call on logout
    clearCredentials: (state) => {
      // Update Redux
      state.user = null;
      state.isAuthenticated = false;

      // Remove user information
      sessionStorage.removeItem("user");
    },
  },
});

export const {
  setCredentials,
  clearCredentials,
} = authSlice.actions;

export default authSlice.reducer;