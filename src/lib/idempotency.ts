const MAX_ENTRIES = 500;

type CompletedEntry<T> = {
  expiresAt: number;
  value: T;
};

const pendingByKey = new Map<string, Promise<unknown>>();
const completedByKey = new Map<string, CompletedEntry<unknown>>();

export function parseIdempotencyKey(request: Request): string | null {
  const raw = request.headers.get("idempotency-key")?.trim();
  if (!raw) return null;
  if (!/^[a-zA-Z0-9._-]{8,128}$/.test(raw)) {
    return null;
  }
  return raw;
}

/**
 * Deduplicates duplicate mutating requests that carry the same `Idempotency-Key` header
 * while in-flight or within `ttlMs` after completion.
 */
export async function runIdempotentRequest<T>(
  scope: string,
  key: string | null,
  execute: () => Promise<T>,
  ttlMs = 120_000,
): Promise<{ result: T; deduplicated: boolean }> {
  if (!key) {
    return { result: await execute(), deduplicated: false };
  }

  const compositeKey = `${scope}:${key}`;
  const now = Date.now();
  const completed = completedByKey.get(compositeKey);
  if (completed) {
    if (completed.expiresAt > now) {
      return { result: completed.value as T, deduplicated: true };
    }
    completedByKey.delete(compositeKey);
  }

  const inFlight = pendingByKey.get(compositeKey);
  if (inFlight) {
    return { result: (await inFlight) as T, deduplicated: true };
  }

  const pending = (async () => {
    try {
      const value = await execute();
      if (completedByKey.size >= MAX_ENTRIES) {
        const oldestKey = completedByKey.keys().next().value;
        if (oldestKey) completedByKey.delete(oldestKey);
      }
      completedByKey.set(compositeKey, { expiresAt: Date.now() + ttlMs, value });
      return value;
    } finally {
      pendingByKey.delete(compositeKey);
    }
  })();

  pendingByKey.set(compositeKey, pending);
  return { result: await pending, deduplicated: false };
}
