import { describe, expect, it, vi } from "vitest";
import { createIdempotencyKey, dedupeInFlight, runWithConcurrency } from "./async-utils";
import { parseIdempotencyKey, runIdempotentRequest } from "./idempotency";

describe("async concurrency and request deduplication helpers", () => {
  it("runs tasks in bounded parallel batches while preserving result order", async () => {
    let active = 0;
    let peak = 0;
    const inputs = [10, 20, 30, 40, 50, 60];

    const results = await runWithConcurrency(inputs, 2, async (value) => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 8));
      active -= 1;
      return value * 2;
    });

    expect(peak).toBeLessThanOrEqual(2);
    expect(peak).toBeGreaterThan(1);
    expect(results).toEqual([20, 40, 60, 80, 100, 120]);
  });

  it("deduplicates concurrent in-flight calls with dedupeInFlight", async () => {
    const spy = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 10));
      return { ok: true };
    });

    const [a, b, c] = await Promise.all([
      dedupeInFlight("test-key-concurrent", spy),
      dedupeInFlight("test-key-concurrent", spy),
      dedupeInFlight("test-key-concurrent", spy),
    ]);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(a).toEqual({ ok: true });
    expect(b).toBe(a);
    expect(c).toBe(a);
  });

  it("caches idempotent POST executions for matching Idempotency-Key headers", async () => {
    let counter = 0;
    const run = () =>
      runIdempotentRequest("scope", "req-12345678", async () => {
        counter += 1;
        return { count: counter };
      });

    const first = await run();
    const second = await run();

    expect(first).toEqual({ result: { count: 1 }, deduplicated: false });
    expect(second).toEqual({ result: { count: 1 }, deduplicated: true });
    expect(counter).toBe(1);
  });

  it("validates Idempotency-Key headers cleanly", () => {
    const reqGood = new Request("https://mksfinejewelry.com/api", {
      headers: { "Idempotency-Key": createIdempotencyKey("import") },
    });
    const reqBad = new Request("https://mksfinejewelry.com/api", {
      headers: { "Idempotency-Key": "bad key with spaces!" },
    });

    expect(parseIdempotencyKey(reqGood)).toMatch(/^import-/);
    expect(parseIdempotencyKey(reqBad)).toBeNull();
  });
});
