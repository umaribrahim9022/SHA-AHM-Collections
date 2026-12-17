import axios from 'axios';

export const API_BASE = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8001';

const responseCache = new Map();
const inflightRequests = new Map();

/**
 * Fast REST GET helper with in-flight deduplication and short TTL memory caching.
 * Prevents duplicate parallel calls to the same endpoint across mounted components.
 */
export const cachedGet = async (path, ttlMs = 60_000) => {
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
 * Global Axios 401 interceptor that transparently refreshes the access token
 * using the 7-day HttpOnly refreshToken cookie and retries the failed request.
 */
export const setupAuthInterceptor = (onSessionExpired) => {
  if (interceptorRegistered) return;
  interceptorRegistered = true;

  axios.interceptors.response.use(
    (response) => response,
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
          refreshPromise = axios
            .post(`${API_BASE}/auth/refresh-token`, {}, { withCredentials: true })
            .finally(() => {
              refreshPromise = null;
            });
        }
        await refreshPromise;
        return axios(originalRequest);
      } catch (refreshError) {
        onSessionExpired?.();
        return Promise.reject(refreshError);
      }
    }
  );
};

