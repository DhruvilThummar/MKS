export type EnvSource = Record<string, string | undefined>;

export function isDirectPostgresUrl(value: string | undefined | null): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.startsWith("postgres://") || trimmed.startsWith("postgresql://")
  );
}

/**
 * Resolves a direct TCP `postgres://` or `postgresql://` connection string for
 * Prisma CLI migrations (`prisma.config.ts`) and seeding.
 */
export function resolveDirectPostgresUrl(env: EnvSource = process.env): string | null {
  const candidates = [
    env.DIRECT_URL,
    env.POSTGRES_URL,
    env.POSTGRES_PRISMA_URL,
    env.DATABASE_URL,
    env.DATABASE_URL_POOLED,
  ];

  for (const candidate of candidates) {
    if (isDirectPostgresUrl(candidate)) {
      return candidate.trim();
    }
  }

  return null;
}

/**
 * Resolves a pooled PostgreSQL connection string for serverless runtime and
 * Next.js build prerendering so parallel workers do not exhaust free-tier direct slots.
 */
export function resolvePooledPostgresUrl(env: EnvSource = process.env): string | null {
  const candidates = [
    env.DATABASE_URL_POOLED,
    env.POSTGRES_PRISMA_URL,
    env.POSTGRES_URL,
    env.DIRECT_URL,
    env.DATABASE_URL,
  ];

  for (const candidate of candidates) {
    if (isDirectPostgresUrl(candidate)) {
      return candidate.trim();
    }
  }

  return null;
}
