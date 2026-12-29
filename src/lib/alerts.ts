const lastAlertBySource = new Map<string, number>();
const ALERT_COOLDOWN_MS = 5 * 60 * 1000;

export type AlertSeverity = "warning" | "critical";

/**
 * Sends a deduplicated operational alert to `UPTIME_ALERT_WEBHOOK_URL`
 * (Slack/Discord/PagerDuty/Better Stack webhook compatible) when configured.
 */
export async function sendOperationalAlert(options: {
  severity: AlertSeverity;
  source: string;
  message: string;
  details?: Record<string, unknown>;
  nowMs?: number;
}): Promise<{ sent: boolean; skippedReason?: string }> {
  const webhookUrl = process.env.UPTIME_ALERT_WEBHOOK_URL?.trim();
  const nowMs = options.nowMs ?? Date.now();
  const lastSent = lastAlertBySource.get(options.source) ?? 0;

  if (nowMs - lastSent < ALERT_COOLDOWN_MS) {
    return { sent: false, skippedReason: "cooldown" };
  }

  lastAlertBySource.set(options.source, nowMs);

  console.error(
    `[alert:${options.severity}:${options.source}] ${options.message}`,
    options.details ?? "",
  );

  if (!webhookUrl) {
    return { sent: false, skippedReason: "unconfigured" };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(webhookUrl, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `[MKS ${options.severity.toUpperCase()}] (${options.source}) ${options.message}`,
        severity: options.severity,
        source: options.source,
        message: options.message,
        details: options.details ?? {},
        timestamp: new Date(nowMs).toISOString(),
      }),
    });
    clearTimeout(timeout);
    return { sent: res.ok };
  } catch {
    return { sent: false, skippedReason: "network_error" };
  }
}
