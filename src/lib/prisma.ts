import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { resolveDirectPostgresUrl } from "@/lib/db-url";

const globalForPrisma = globalThis as typeof globalThis & {
  mksPrisma?: PrismaClient;
};

export function getPrismaClient(): PrismaClient | null {
  const connectionString = resolveDirectPostgresUrl(process.env);
  if (!connectionString) return null;

  if (!globalForPrisma.mksPrisma) {
    const adapter = new PrismaPg({ connectionString, max: 5 });
    globalForPrisma.mksPrisma = new PrismaClient({ adapter });
  }

  return globalForPrisma.mksPrisma;
}
