import { Prisma } from "@/generated/prisma/client";
import { sendOperationalAlert } from "@/lib/alerts";
import { getPrismaClient } from "@/lib/prisma";

export type DeadLetterJobType = "click_event_record" | "page_view_record";

type InMemoryDlqEntry = {
  id: string;
  jobType: string;
  payload: Record<string, unknown>;
  error: string;
  attempts: number;
  status: string;
  createdAt: string;
};

const MAX_MEMORY_DLQ = 200;
const memoryDlq: InMemoryDlqEntry[] = [];
const MAX_RETRY_ATTEMPTS = 5;

function computeNextRetryAt(attempts: number, nowMs = Date.now()): Date {
  const backoffSeconds = Math.min(3600, 30 * 2 ** Math.max(0, attempts - 1));
  return new Date(nowMs + backoffSeconds * 1000);
}

/**
 * Persists a failed background job into `DeadLetterJob` so no analytics/sync work is lost.
 */
export async function enqueueDeadLetterJob(options: {
  jobType: DeadLetterJobType | string;
  payload: Record<string, unknown>;
  error: unknown;
}): Promise<void> {
  const message =
    options.error instanceof Error
      ? options.error.message
      : String(options.error ?? "Unknown job error");

  const prisma = getPrismaClient();
  if (prisma) {
    try {
      await prisma.deadLetterJob.create({
        data: {
          jobType: options.jobType,
          payload: options.payload as Prisma.InputJsonValue,
          error: message.slice(0, 1000),
          attempts: 1,
          status: "PENDING",
          nextRetryAt: computeNextRetryAt(1),
        },
      });
      return;
    } catch {
      // Fall through to in-memory ring buffer if DB itself is down
    }
  }

  if (memoryDlq.length >= MAX_MEMORY_DLQ) {
    memoryDlq.shift();
  }
  memoryDlq.push({
    id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    jobType: options.jobType,
    payload: options.payload,
    error: message.slice(0, 1000),
    attempts: 1,
    status: "PENDING",
    createdAt: new Date().toISOString(),
  });

  await sendOperationalAlert({
    severity: "warning",
    source: `dlq:${options.jobType}`,
    message: `Background job queued in DLQ fallback: ${message}`,
  }).catch(() => {});
}

export async function getDeadLetterSummary() {
  const prisma = getPrismaClient();
  if (!prisma) {
    return {
      source: "memory" as const,
      pendingCount: memoryDlq.length,
      deadCount: 0,
      resolvedCount: 0,
      recent: memoryDlq.slice(-15).reverse(),
    };
  }

  const [pendingCount, deadCount, resolvedCount, recent] = await Promise.all([
    prisma.deadLetterJob.count({ where: { status: { in: ["PENDING", "RETRIED"] } } }),
    prisma.deadLetterJob.count({ where: { status: "DEAD" } }),
    prisma.deadLetterJob.count({ where: { status: "RESOLVED" } }),
    prisma.deadLetterJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        jobType: true,
        status: true,
        attempts: true,
        error: true,
        nextRetryAt: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    source: "database" as const,
    pendingCount,
    deadCount,
    resolvedCount,
    recent,
  };
}

/**
 * Replays due dead-letter jobs cleanly, marking resolved or rescheduling with backoff.
 */
export async function replayDeadLetterJobs(options: {
  limit?: number;
} = {}): Promise<{ processed: number; resolved: number; rescheduled: number; dead: number }> {
  const prisma = getPrismaClient();
  if (!prisma) {
    return { processed: 0, resolved: 0, rescheduled: 0, dead: 0 };
  }

  const limit = Math.max(1, Math.min(100, options.limit ?? 25));
  const now = new Date();
  const due = await prisma.deadLetterJob.findMany({
    where: {
      status: { in: ["PENDING", "RETRIED"] },
      nextRetryAt: { lte: now },
    },
    orderBy: { nextRetryAt: "asc" },
    take: limit,
  });

  let resolved = 0;
  let rescheduled = 0;
  let dead = 0;

  for (const job of due) {
    const payload = (job.payload ?? {}) as Record<string, unknown>;
    try {
      if (job.jobType === "click_event_record") {
        await prisma.clickEvent.create({
          data: {
            productId: String(payload.productId),
            placement: String(payload.placement ?? "product_page"),
            country: typeof payload.country === "string" ? payload.country : null,
            referrerHost:
              typeof payload.referrerHost === "string" ? payload.referrerHost : null,
            deviceType: typeof payload.deviceType === "string" ? payload.deviceType : null,
            isBot: Boolean(payload.isBot),
            sessionHash:
              typeof payload.sessionHash === "string" ? payload.sessionHash : null,
          },
        });
      } else if (job.jobType === "page_view_record") {
        await prisma.pageView.create({
          data: {
            path: String(payload.path ?? "/"),
            productId: typeof payload.productId === "string" ? payload.productId : null,
            country: typeof payload.country === "string" ? payload.country : null,
            referrerHost:
              typeof payload.referrerHost === "string" ? payload.referrerHost : null,
            deviceType: typeof payload.deviceType === "string" ? payload.deviceType : null,
            sessionHash:
              typeof payload.sessionHash === "string" ? payload.sessionHash : null,
          },
        });
      } else {
        throw new Error(`Unsupported DLQ job type: ${job.jobType}`);
      }

      await prisma.deadLetterJob.update({
        where: { id: job.id },
        data: { status: "RESOLVED", resolvedAt: new Date() },
      });
      resolved += 1;
    } catch (error) {
      const nextAttempts = job.attempts + 1;
      const isDead = nextAttempts >= MAX_RETRY_ATTEMPTS;
      const errMsg = error instanceof Error ? error.message : String(error);

      await prisma.deadLetterJob.update({
        where: { id: job.id },
        data: {
          attempts: nextAttempts,
          status: isDead ? "DEAD" : "RETRIED",
          error: errMsg.slice(0, 1000),
          lastErrorAt: new Date(),
          nextRetryAt: computeNextRetryAt(nextAttempts),
        },
      });

      if (isDead) {
        dead += 1;
        await sendOperationalAlert({
          severity: "critical",
          source: `dlq:${job.jobType}`,
          message: `Dead-letter job ${job.id} exhausted ${MAX_RETRY_ATTEMPTS} retries.`,
          details: { jobId: job.id, error: errMsg },
        });
      } else {
        rescheduled += 1;
      }
    }
  }

  return {
    processed: due.length,
    resolved,
    rescheduled,
    dead,
  };
}
