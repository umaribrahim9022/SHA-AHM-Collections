import axios from 'axios';
import {
  getStoredAccessToken,
  getStoredRefreshToken,
  saveStoredTokens,
} from '../Slice/AuthSlice.js';

const isHostedProd =
  typeof window !== 'undefined' &&
  import.meta.env.PROD &&
  !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);

export const API_BASE = isHostedProd
  ? '/api'
  : import.meta.env.VITE_BACKEND_URL || 'http://localhost:8001';

axios.defaults.timeout = 30000;

const responseCache = new Map();
const inflightRequests = new Map();

/**
 * Fast REST GET helper with in-flight deduplication and short TTL memory caching.
 * Prevents duplicate parallel calls to the same endpoint across mounted components.
 */
export const cachedGet = async (path, ttlMs = 120_000) => {
  const url = `${API_BASE}${path}`;
  const cached = responseCache.get(url);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  if (inflightRequests.has(url)) {
    return inflightRequests.get(url);
  }

  const reqPromise = axios
    .get(url)
    .then((res) => {
      responseCache.set(url, { data: res.data, expiresAt: Date.now() + ttlMs });
      return res.data;
    })
    .finally(() => {
      inflightRequests.delete(url);
    });

  inflightRequests.set(url, reqPromise);
  return reqPromise;
};

export const primeCache = (path, data, ttlMs = 60_000) => {
  const url = `${API_BASE}${path}`;
  responseCache.set(url, { data, expiresAt: Date.now() + ttlMs });
};

/**
 * Always fetch fresh data from the backend (bypassing client & browser HTTP cache),
 * then refresh the client memory cache with the latest response.
 */
export const freshGet = async (path, ttlMs = 60_000) => {
  const url = `${API_BASE}${path}`;
  const res = await axios.get(url, { params: { _ts: Date.now() } });
  responseCache.set(url, { data: res.data, expiresAt: Date.now() + ttlMs });
  return res.data;
};

/**
 * Invalidate cached GET responses matching any path prefix (or clear all when omitted).
 * Useful after admin create/update/delete mutations so storefront shows fresh data immediately.
 */
export const invalidateClientCache = (...prefixes) => {
  if (prefixes.length === 0) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (prefixes.some((p) => key.includes(p))) {
      responseCache.delete(key);
    }
  }
};

let refreshPromise = null;
let interceptorRegistered = false;

/**
 * Global Axios request + 401 refresh interceptor:
 * - Uses same-origin first-party cookies where supported AND attaches Bearer/refresh headers
 *   as fallback for mobile browsers / in-app WebViews that block cookies.
 */
export const setupAuthInterceptor = (onSessionExpired) => {
  if (interceptorRegistered) return;
  interceptorRegistered = true;

  axios.interceptors.request.use((config) => {
    const reqUrl = String(config?.url || '');
    if (reqUrl.startsWith(API_BASE)) {
      config.withCredentials = true;
      const accessToken = getStoredAccessToken();
      const refreshToken = getStoredRefreshToken();
      config.headers = config.headers || {};
      if (accessToken && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
      if (refreshToken && !config.headers['X-Refresh-Token']) {
        config.headers['X-Refresh-Token'] = refreshToken;
      }
    }
    return config;
  });

  axios.interceptors.response.use(
    (response) => {
      const rotatedToken = response?.headers?.['x-new-access-token'];
      if (rotatedToken) {
        saveStoredTokens(rotatedToken);
      }
      return response;
    },
    async (error) => {
      const originalRequest = error?.config;
      const status = error?.response?.status;
      const url = String(originalRequest?.url || '');

      const isAuthEndpoint =
        url.includes('/auth/login') ||
        url.includes('/auth/register') ||
        url.includes('/auth/verify-otp') ||
        url.includes('/auth/refresh-token') ||
        url.includes('/auth/logout');

      if (status !== 401 || !originalRequest || originalRequest._retry || isAuthEndpoint) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          const storedRefresh = getStoredRefreshToken();
          refreshPromise = axios
            .post(
              `${API_BASE}/auth/refresh-token`,
              storedRefresh ? { refreshToken: storedRefresh } : {},
              { withCredentials: true }
            )
            .finally(() => {
              refreshPromise = null;
            });
        }
        const refreshRes = await refreshPromise;
        const nextAccess = refreshRes?.data?.accessToken;
        const nextRefresh = refreshRes?.data?.refreshToken;
        if (nextAccess || nextRefresh) {
          saveStoredTokens(nextAccess, nextRefresh);
        }
        if (nextAccess) {
          originalRequest.headers = {
            ...(originalRequest.headers || {}),
            Authorization: `Bearer ${nextAccess}`,
          };
        }
        return axios(originalRequest);
      } catch (refreshError) {
        if (!originalRequest._skipAuthLogout) {
          onSessionExpired?.();
        }
        return Promise.reject(refreshError);
      }
    }
  );
};

