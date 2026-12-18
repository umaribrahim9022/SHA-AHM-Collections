import { createSlice } from "@reduxjs/toolkit";

const USER_STORAGE_KEY = "user";
const ACCESS_TOKEN_KEY = "shaahm_access_token";
const REFRESH_TOKEN_KEY = "shaahm_refresh_token";

export const getStoredAccessToken = () => {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const getStoredRefreshToken = () => {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const saveStoredTokens = (accessToken, refreshToken) => {
  if (typeof window === "undefined") return;
  try {
    if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  } catch {
    // ignore storage errors in restricted webviews
  }
};

export const clearStoredTokens = () => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
};

// Load persisted user from localStorage (migrating any legacy sessionStorage session)
const readSavedUser = () => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY) || sessionStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && !localStorage.getItem(USER_STORAGE_KEY)) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    console.error("Invalid user data in storage");
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
      sessionStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // ignore
    }
    return null;
  }
};

const parsedUser = readSavedUser();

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
      const { user, accessToken, refreshToken } = action.payload || {};

      state.user = user;
      state.isAuthenticated = !!user;

      if (typeof window !== "undefined") {
        try {
          if (user) {
            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
          }
          sessionStorage.removeItem(USER_STORAGE_KEY);
        } catch {
          // ignore storage errors
        }
      }

      if (accessToken || refreshToken) {
        saveStoredTokens(accessToken, refreshToken);
      }
    },

    // Call on logout
    clearCredentials: (state) => {
      state.user = null;
      state.isAuthenticated = false;

      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem(USER_STORAGE_KEY);
          sessionStorage.removeItem(USER_STORAGE_KEY);
        } catch {
          // ignore storage errors
        }
      }
      clearStoredTokens();
    },
  },
});

export const {
  setCredentials,
  clearCredentials,
} = authSlice.actions;

export default authSlice.reducer;