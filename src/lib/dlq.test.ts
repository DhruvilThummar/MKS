import { afterEach, describe, expect, it, vi } from "vitest";
import { sendOperationalAlert } from "./alerts";
import { enqueueDeadLetterJob, getDeadLetterSummary } from "./dlq";

describe("dead-letter queue & alerting", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.UPTIME_ALERT_WEBHOOK_URL;
  });

  it("records failed background jobs into DLQ fallback when DB is unavailable", async () => {
    await enqueueDeadLetterJob({
      jobType: "click_event_record",
      payload: { productId: "prod-1", placement: "hero" },
      error: new Error("Connection reset"),
    });

    const summary = await getDeadLetterSummary();
    expect(summary.source).toBe("memory");
    expect(summary.pendingCount).toBeGreaterThanOrEqual(1);
    expect(summary.recent[0]?.jobType).toBe("click_event_record");
  });

  it("deduplicates uptime alerts within the 5-minute cooldown window", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    process.env.UPTIME_ALERT_WEBHOOK_URL = "https://hooks.example.test/alerts";

    const t0 = Date.UTC(2026, 11, 29, 12, 0, 0);
    const first = await sendOperationalAlert({
      severity: "critical",
      source: "unit-test-health",
      message: "DB down",
      nowMs: t0,
    });
    const second = await sendOperationalAlert({
      severity: "critical",
      source: "unit-test-health",
      message: "DB still down",
      nowMs: t0 + 30_000,
    });

    expect(first.sent).toBe(true);
    expect(second).toEqual({ sent: false, skippedReason: "cooldown" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
