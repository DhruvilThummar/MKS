import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as typeof globalThis & {
  mksPrisma?: PrismaClient;
};

export function getPrismaClient(): PrismaClient | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;

  if (!globalForPrisma.mksPrisma) {
    const adapter = new PrismaPg({ connectionString });
    globalForPrisma.mksPrisma = new PrismaClient({ adapter });
  }

  return globalForPrisma.mksPrisma;
}
