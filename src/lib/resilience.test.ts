import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BackpressureError,
  fetchWithRetry,
  getActiveConcurrency,
  retryWithBackoff,
  withBackpressure,
} from "./resilience";

describe("resilience helpers (exponential backoff & backpressure)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("retries transient failures with exponential backoff and resolves once successful", async () => {
    let calls = 0;
    const result = await retryWithBackoff(
      async () => {
        calls += 1;
        if (calls < 3) {
          throw new Error("Transient ECONNRESET");
        }
        return "recovered";
      },
      { maxAttempts: 3, baseDelayMs: 25, maxDelayMs: 60, randomFn: () => 0.5 },
    );

    expect(calls).toBe(3);
    expect(result).toBe("recovered");
  });

  it("retries fetch on 503 responses and returns the final 200 response", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("busy", { status: 503 }))
      .mockResolvedValueOnce(new Response("<xml>ok</xml>", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await fetchWithRetry(
      "https://example.com/fx",
      {},
      { timeoutMs: 2000, maxAttempts: 2, baseDelayMs: 25 },
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.status).toBe(200);
  });

  it("enforces backpressure and releases concurrency slots after rejection/completion", async () => {
    let releaseFirst!: () => void;
    const firstDone = new Promise<void>((r) => {
      releaseFirst = r;
    });

    const p1 = withBackpressure("unit_scope", 1, async () => {
      await firstDone;
      return "done";
    });

    expect(getActiveConcurrency("unit_scope")).toBe(1);

    await expect(
      withBackpressure("unit_scope", 1, async () => "overflow", 7),
    ).rejects.toBeInstanceOf(BackpressureError);

    releaseFirst();
    await expect(p1).resolves.toBe("done");
    expect(getActiveConcurrency("unit_scope")).toBe(0);
  });
});
