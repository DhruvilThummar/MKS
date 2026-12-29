import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import {
  resolvePooledPostgresUrl,
  resolveReadReplicaPostgresUrl,
} from "@/lib/db-url";

const globalForPrisma = globalThis as typeof globalThis & {
  mksPrisma?: PrismaClient;
  mksReadPrisma?: PrismaClient;
};

export function getPrismaClient(): PrismaClient | null {
  const connectionString = resolvePooledPostgresUrl(process.env);
  if (!connectionString) return null;

  if (!globalForPrisma.mksPrisma) {
    const adapter = new PrismaPg({
      connectionString,
      max: 2,
      idleTimeoutMillis: 10_000,
    });
    globalForPrisma.mksPrisma = new PrismaClient({ adapter });
  }

  return globalForPrisma.mksPrisma;
}

/**
 * Returns a pooled Prisma client bound to `DATABASE_REPLICA_URL` (if configured),
 * falling back transparently to the primary pooled client.
 */
export function getReadPrismaClient(): PrismaClient | null {
  const replicaUrl = resolveReadReplicaPostgresUrl(process.env);
  if (!replicaUrl) {
    return getPrismaClient();
  }

  if (!globalForPrisma.mksReadPrisma) {
    const adapter = new PrismaPg({
      connectionString: replicaUrl,
      max: 4,
      idleTimeoutMillis: 10_000,
    });
    globalForPrisma.mksReadPrisma = new PrismaClient({ adapter });
  }

  return globalForPrisma.mksReadPrisma;
}

/**
 * Gracefully disconnects primary and read-replica database pools on process shutdown.
 */
export async function disconnectPrismaClients(): Promise<void> {
  const tasks: Array<Promise<void>> = [];
  if (globalForPrisma.mksPrisma) {
    const client = globalForPrisma.mksPrisma;
    globalForPrisma.mksPrisma = undefined;
    tasks.push(client.$disconnect().catch(() => {}));
  }
  if (globalForPrisma.mksReadPrisma) {
    const readClient = globalForPrisma.mksReadPrisma;
    globalForPrisma.mksReadPrisma = undefined;
    tasks.push(readClient.$disconnect().catch(() => {}));
  }
  await Promise.all(tasks);
}
