export type EnvSource = Record<string, string | undefined>;

const LEGACY_SSL_MODES = new Set(["prefer", "require", "verify-ca"]);

export function normalizePostgresSslMode(connectionString: string): string {
  const trimmed = connectionString.trim();
  try {
    const url = new URL(trimmed);
    const sslMode = url.searchParams.get("sslmode")?.toLowerCase();
    const compat = url.searchParams.get("uselibpqcompat");
    if (!compat && sslMode && LEGACY_SSL_MODES.has(sslMode)) {
      url.searchParams.set("sslmode", "verify-full");
      return url.toString();
    }
  } catch {
    return trimmed;
  }
  return trimmed;
}

export function isDirectPostgresUrl(value: string | undefined | null): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.startsWith("postgres://") || trimmed.startsWith("postgresql://")
  );
}

function resolveFirstPostgresUrl(
  candidates: Array<string | undefined>,
): string | null {
  for (const candidate of candidates) {
    if (isDirectPostgresUrl(candidate)) {
      return normalizePostgresSslMode(candidate);
    }
  }
  return null;
}

/**
 * Resolves a direct TCP `postgres://` or `postgresql://` connection string for
 * Prisma CLI migrations (`prisma.config.ts`) and seeding.
 */
export function resolveDirectPostgresUrl(env: EnvSource = process.env): string | null {
  return resolveFirstPostgresUrl([
    env.DIRECT_URL,
    env.POSTGRES_URL,
    env.POSTGRES_PRISMA_URL,
    env.DATABASE_URL,
    env.DATABASE_URL_POOLED,
  ]);
}

/**
 * Resolves a pooled PostgreSQL connection string for serverless runtime and
 * Next.js build prerendering so parallel workers do not exhaust free-tier direct slots.
 */
export function resolvePooledPostgresUrl(env: EnvSource = process.env): string | null {
  return resolveFirstPostgresUrl([
    env.DATABASE_URL_POOLED,
    env.POSTGRES_PRISMA_URL,
    env.POSTGRES_URL,
    env.DIRECT_URL,
    env.DATABASE_URL,
  ]);
}

/**
 * Resolves an optional PostgreSQL read-replica connection string for splitting
 * read-heavy catalog and analytics queries away from the primary writer database.
 */
export function resolveReadReplicaPostgresUrl(env: EnvSource = process.env): string | null {
  return resolveFirstPostgresUrl([
    env.DATABASE_REPLICA_URL,
    env.POSTGRES_REPLICA_URL,
    env.READ_REPLICA_URL,
  ]);
}
