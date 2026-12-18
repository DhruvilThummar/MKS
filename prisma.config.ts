import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile?.(".env.local");
} catch {
  // Ignore missing .env.local
}
try {
  process.loadEnvFile?.(".env");
} catch {
  // Ignore missing .env
}

const directPostgresUrl =
  [
    process.env.DIRECT_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL,
  ].find(
    (value) =>
      typeof value === "string" &&
      (value.trim().startsWith("postgres://") ||
        value.trim().startsWith("postgresql://")),
  )?.trim() ?? "postgresql://postgres:postgres@127.0.0.1:5432/postgres";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: directPostgresUrl,
  },
});
