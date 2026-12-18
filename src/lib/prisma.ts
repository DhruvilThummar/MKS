import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { resolvePooledPostgresUrl } from "@/lib/db-url";

const globalForPrisma = globalThis as typeof globalThis & {
  mksPrisma?: PrismaClient;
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
