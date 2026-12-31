const DEFAULT_MAX_SIZE = 500;
const state =
  globalThis.__lcMemCacheState ||
  (globalThis.__lcMemCacheState = {
    store: new Map(),
    hits: 0,
    misses: 0,
    maxSize: DEFAULT_MAX_SIZE,
    startedAt: Date.now(),
  });

function evictIfNeeded() {
  while (state.store.size >= state.maxSize) {
    const oldestKey = state.store.keys().next().value;
    if (oldestKey === undefined) break;
    state.store.delete(oldestKey);
  }
}

export function getCache(key) {
  const entry = state.store.get(key);
  if (!entry) {
    state.misses += 1;
    return null;
  }
  if (Date.now() > entry.expiresAt) {
    state.store.delete(key);
    state.misses += 1;
    return null;
  }
  state.store.delete(key);
  state.store.set(key, entry);
  state.hits += 1;
  return entry.value;
}

export function setCache(key, value, ttlSeconds = 300) {
  const ttlMs = Math.max(1, Number(ttlSeconds) || 300) * 1000;
  if (state.store.has(key)) state.store.delete(key);
  evictIfNeeded();
  state.store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
    createdAt: Date.now(),
  });
  return value;
}

export function invalidateCachePrefix(prefix = '') {
  let removed = 0;
  if (!prefix) {
    removed = state.store.size;
    state.store.clear();
    return removed;
  }
  for (const key of Array.from(state.store.keys())) {
    if (key.startsWith(prefix)) {
      state.store.delete(key);
      removed += 1;
    }
  }
  return removed;
}

export function incrWithTtl(key, windowSeconds = 60) {
  const now = Date.now();
  const existing = state.store.get(key);
  if (!existing || now > existing.expiresAt) {
    evictIfNeeded();
    const entry = {
      value: 1,
      expiresAt: now + Math.max(1, Number(windowSeconds) || 60) * 1000,
      createdAt: now,
    };
    state.store.set(key, entry);
    return { count: 1, resetAt: entry.expiresAt };
  }
  existing.value = Number(existing.value || 0) + 1;
  return { count: existing.value, resetAt: existing.expiresAt };
}

export function getCacheStats() {
  const now = Date.now();
  for (const [k, v] of state.store.entries()) {
    if (now > v.expiresAt) state.store.delete(k);
  }
  const total = state.hits + state.misses;
  return {
    backend: 'memory',
    hits: state.hits,
    misses: state.misses,
    hitRate: total > 0 ? Math.round((state.hits / total) * 1000) / 10 : 0,
    size: state.store.size,
    maxSize: state.maxSize,
    uptimeSeconds: Math.floor((now - state.startedAt) / 1000),
  };
}

export function shouldBypassCache(request) {
  try {
    const url = new URL(request.url);
    return url.searchParams.get('refresh') === '1';
  } catch {
    return false;
  }
}

export function resetCacheStatsForTest() {
  state.store.clear();
  state.hits = 0;
  state.misses = 0;
  state.startedAt = Date.now();
}
