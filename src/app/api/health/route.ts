import { NextResponse } from "next/server";
import { sendOperationalAlert } from "@/lib/alerts";
import { resolveReadReplicaPostgresUrl } from "@/lib/db-url";
import { getPrismaClient, getReadPrismaClient } from "@/lib/prisma";

async function pingDatabase(client: NonNullable<ReturnType<typeof getPrismaClient>>): Promise<number> {
  const start = performance.now();
  await Promise.race([
    client.$queryRaw`SELECT 1`,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Database ping timeout")), 2500),
    ),
  ]);
  return Math.round(performance.now() - start);
}

export async function GET() {
  const primary = getPrismaClient();
  const hasReplica = Boolean(resolveReadReplicaPostgresUrl(process.env));
  const replica = hasReplica ? getReadPrismaClient() : null;

  let primaryStatus: "ok" | "unconfigured" | "error" = "unconfigured";
  let primaryLatencyMs: number | null = null;
  let replicaStatus: "ok" | "unconfigured" | "error" = "unconfigured";
  let replicaLatencyMs: number | null = null;

  if (primary) {
    try {
      primaryLatencyMs = await pingDatabase(primary);
      primaryStatus = "ok";
    } catch (error) {
      primaryStatus = "error";
      await sendOperationalAlert({
        severity: "critical",
        source: "health_check_primary_db",
        message: "Primary PostgreSQL database health check failed.",
        details: {
          error: error instanceof Error ? error.message : "Unknown error",
        },
      });
    }
  }

  if (replica && replica !== primary) {
    try {
      replicaLatencyMs = await pingDatabase(replica);
      replicaStatus = "ok";
    } catch {
      replicaStatus = "error";
    }
  }

  const healthy = primaryStatus !== "error";
  const status = !healthy ? "unhealthy" : replicaStatus === "error" ? "degraded" : "ok";

  const response = NextResponse.json(
    {
      status,
      timestamp: new Date().toISOString(),
      checks: {
        primaryDb: { status: primaryStatus, latencyMs: primaryLatencyMs },
        readReplica: { status: replicaStatus, latencyMs: replicaLatencyMs },
      },
    },
    { status: healthy ? 200 : 503 },
  );
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
