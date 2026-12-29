import { getPrismaClient } from "@/lib/prisma";
import { createRateLimitKey } from "@/lib/redirect-analytics";

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
};

const memoryBuckets = new Map<string, { windowStartMs: number; hits: number }>();

function checkInMemoryRateLimit(
  key: string,
  windowStartMs: number,
  limit: number,
  retryAfterSeconds: number,
): RateLimitResult {
  const existing = memoryBuckets.get(key);
  if (!existing || existing.windowStartMs !== windowStartMs) {
    memoryBuckets.set(key, { windowStartMs, hits: 1 });
    return {
      allowed: true,
      retryAfterSeconds,
      remaining: Math.max(0, limit - 1),
    };
  }

  existing.hits += 1;
  return {
    allowed: existing.hits <= limit,
    retryAfterSeconds,
    remaining: Math.max(0, limit - existing.hits),
  };
}

/**
 * Enforces a sliding-window DB-backed rate limit (with in-memory fallback when DB is unavailable in local preview).
 */
export async function checkRateLimit(options: {
  scope: string;
  ip: string;
  limit: number;
  windowMs: number;
}): Promise<RateLimitResult> {
  const now = new Date();
  const windowStartMs = Math.floor(now.getTime() / options.windowMs) * options.windowMs;
  const windowStart = new Date(windowStartMs);
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((windowStartMs + options.windowMs - now.getTime()) / 1000),
  );

  const secret = process.env.RATE_LIMIT_SECRET || "local-development-fallback-rate-limit-secret-key";
  const key = `${options.scope}:${createRateLimitKey(options.ip, secret, now)}`;

  const prisma = getPrismaClient();
  if (prisma) {
    try {
      const [bucket] = await prisma.$queryRaw<Array<{ hits: number }>>`
        INSERT INTO "RateLimitBucket" ("key", "windowStart", "hits")
        VALUES (${key}, ${windowStart}, 1)
        ON CONFLICT ("key", "windowStart")
        DO UPDATE SET "hits" = "RateLimitBucket"."hits" + 1
        RETURNING "hits"
      `;

      const hits = bucket?.hits ?? 1;
      return {
        allowed: hits <= options.limit,
        retryAfterSeconds,
        remaining: Math.max(0, options.limit - hits),
      };
    } catch {
      return checkInMemoryRateLimit(key, windowStartMs, options.limit, retryAfterSeconds);
    }
  }

  return checkInMemoryRateLimit(key, windowStartMs, options.limit, retryAfterSeconds);
}
