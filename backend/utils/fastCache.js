/**
 * Ultra-fast in-memory TTL cache for REST API read endpoints.
 * Eliminates multi-second MongoDB Atlas roundtrips when Redis is unavailable.
 */
const store = new Map();

export const fastCacheGet = (key) => {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
};

export const fastCacheSet = (key, value, ttlMs = 60_000) => {
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
};

export const fastCacheInvalidate = (...prefixes) => {
  if (prefixes.length === 0) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (prefixes.some((p) => key.startsWith(p))) {
      store.delete(key);
    }
  }
};

