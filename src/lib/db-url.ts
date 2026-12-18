export type EnvSource = Record<string, string | undefined>;

export function isDirectPostgresUrl(value: string | undefined | null): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.startsWith("postgres://") || trimmed.startsWith("postgresql://")
  );
}

/**
 * Resolves a TCP `postgres://` or `postgresql://` connection string for `@prisma/adapter-pg`
 * and Prisma CLI migrations. When connected to Prisma Postgres on Vercel, `DATABASE_URL`
 * may hold a `prisma+postgres://` Accelerate URL while `POSTGRES_URL` / `DIRECT_URL` holds
 * the direct PostgreSQL connection string required by `pg`.
 */
export function resolveDirectPostgresUrl(env: EnvSource = process.env): string | null {
  const candidates = [
    env.DIRECT_URL,
    env.POSTGRES_URL,
    env.POSTGRES_PRISMA_URL,
    env.DATABASE_URL,
  ];

  for (const candidate of candidates) {
    if (isDirectPostgresUrl(candidate)) {
      return candidate.trim();
    }
  }

  return null;
}
