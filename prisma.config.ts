import { defineConfig } from "prisma/config";
import { resolveDirectPostgresUrl } from "./src/lib/db-url";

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
  resolveDirectPostgresUrl(process.env) ??
  "postgresql://postgres:postgres@127.0.0.1:5432/postgres";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: directPostgresUrl,
  },
});
