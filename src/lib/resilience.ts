export class BackpressureError extends Error {
  readonly retryAfterSeconds: number;

  constructor(message = "Server is busy. Please retry shortly.", retryAfterSeconds = 5) {
    super(message);
    this.name = "BackpressureError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const activeByScope = new Map<string, number>();

export function getActiveConcurrency(scope: string): number {
  return activeByScope.get(scope) ?? 0;
}

/**
 * Limits simultaneous in-flight executions for heavy/DB-bound endpoints per runtime instance
 * so traffic spikes shed cleanly with `BackpressureError` (503 Retry-After) instead of queuing.
 */
export async function withBackpressure<T>(
  scope: string,
  maxConcurrent: number,
  fn: () => Promise<T>,
  retryAfterSeconds = 5,
): Promise<T> {
  const current = activeByScope.get(scope) ?? 0;
  if (current >= Math.max(1, maxConcurrent)) {
    throw new BackpressureError(
      `Concurrency cap reached for ${scope}; retry shortly.`,
      retryAfterSeconds,
    );
  }

  activeByScope.set(scope, current + 1);
  try {
    return await fn();
  } finally {
    const remaining = (activeByScope.get(scope) ?? 1) - 1;
    if (remaining <= 0) {
      activeByScope.delete(scope);
    } else {
      activeByScope.set(scope, remaining);
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function retryWithBackoff<T>(
  fn: (attempt: number) => Promise<T>,
  options: {
    maxAttempts?: number;
    baseDelayMs?: number;
    maxDelayMs?: number;
    shouldRetry?: (error: unknown, attempt: number) => boolean;
    randomFn?: () => number;
  } = {},
): Promise<T> {
  const maxAttempts = Math.max(1, options.maxAttempts ?? 3);
  const baseDelayMs = Math.max(25, options.baseDelayMs ?? 200);
  const maxDelayMs = Math.max(baseDelayMs, options.maxDelayMs ?? 4000);
  const shouldRetry = options.shouldRetry ?? (() => true);
  const randomFn = options.randomFn ?? Math.random;

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      if (attempt >= maxAttempts || !shouldRetry(error, attempt)) {
        throw error;
      }
      const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
      const jitter = 0.5 + randomFn();
      await sleep(Math.round(exponential * jitter));
    }
  }

  throw lastError;
}

const RETRYABLE_HTTP_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

/**
 * Performs `fetch` with per-attempt AbortController timeout and exponential backoff with jitter
 * on network errors or transient 408/429/5xx responses.
 */
export async function fetchWithRetry(
  url: string,
  init: RequestInit = {},
  options: {
    timeoutMs?: number;
    maxAttempts?: number;
    baseDelayMs?: number;
    maxDelayMs?: number;
  } = {},
): Promise<Response> {
  const timeoutMs = options.timeoutMs ?? 4500;
  const maxAttempts = Math.max(1, options.maxAttempts ?? 3);
  const baseDelayMs = Math.max(25, options.baseDelayMs ?? 250);
  const maxDelayMs = Math.max(baseDelayMs, options.maxDelayMs ?? 3000);

  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...init,
        signal: init.signal ?? controller.signal,
      });

      if (RETRYABLE_HTTP_STATUSES.has(response.status) && attempt < maxAttempts) {
        await response.body?.cancel().catch(() => undefined);
        const retryAfterHeader = response.headers.get("retry-after");
        const retryAfterMs = retryAfterHeader
          ? Math.min(maxDelayMs, Math.max(0, Number(retryAfterHeader) * 1000 || 0))
          : 0;
        const backoff = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
        const delayMs = Math.max(retryAfterMs, Math.round(backoff * (0.5 + Math.random())));
        await sleep(delayMs);
        continue;
      }

      return response;
    } catch (error) {
      lastError = error;
      if (attempt >= maxAttempts || init.signal?.aborted) {
        throw error;
      }
      const backoff = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
      await sleep(Math.round(backoff * (0.5 + Math.random())));
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
}
