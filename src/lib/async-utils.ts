const inFlightRequests = new Map<string, Promise<unknown>>();
const responseCache = new Map<string, { expiresAt: number; value: unknown }>();

/**
 * Runs async tasks across an array in bounded parallel batches, preserving item order.
 */
export async function runWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];
  const limit = Math.max(1, Math.min(Math.floor(concurrency), items.length));
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function consume() {
    while (true) {
      const current = nextIndex;
      nextIndex += 1;
      if (current >= items.length) return;
      results[current] = await worker(items[current], current);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => consume()));
  return results;
}

/**
 * Shares a single in-flight Promise for identical concurrent requests and optionally caches
 * successful values for `ttlMs` in memory to eliminate duplicate network round-trips.
 */
export async function dedupeInFlight<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: { ttlMs?: number } = {},
): Promise<T> {
  const ttlMs = options.ttlMs ?? 0;
  if (ttlMs > 0) {
    const cached = responseCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T;
    }
    responseCache.delete(key);
  }

  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing as Promise<T>;
  }

  const pending = (async () => {
    try {
      const result = await fetcher();
      if (ttlMs > 0) {
        if (responseCache.size > 200) {
          const oldestKey = responseCache.keys().next().value;
          if (oldestKey) responseCache.delete(oldestKey);
        }
        responseCache.set(key, { expiresAt: Date.now() + ttlMs, value: result });
      }
      return result;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, pending);
  return pending;
}

/**
 * Generates an opaque idempotency key for safe client retries on mutating endpoints.
 */
export function createIdempotencyKey(prefix = "mks"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
