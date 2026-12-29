import { describe, expect, it } from "vitest";
import {
  isDirectPostgresUrl,
  normalizePostgresSslMode,
  resolveDirectPostgresUrl,
  resolvePooledPostgresUrl,
  resolveReadReplicaPostgresUrl,
} from "./db-url";

describe("resolveDirectPostgresUrl", () => {
  it("prefers POSTGRES_URL or DIRECT_URL when DATABASE_URL is a prisma+postgres Accelerate URL and upgrades sslmode=require to verify-full", () => {
    const resolved = resolveDirectPostgresUrl({
      DATABASE_URL: "prisma+postgres://accelerate.prisma-data.net/?api_key=abc",
      POSTGRES_URL: "postgres://user:pass@db.prisma.io:5432/postgres?sslmode=require",
    });

    expect(resolved).toBe(
      "postgres://user:pass@db.prisma.io:5432/postgres?sslmode=verify-full",
    );
  });

  it("preserves sslmode=require when uselibpqcompat=true is explicitly set", () => {
    expect(
      normalizePostgresSslMode(
        "postgres://user:pass@db.prisma.io:5432/postgres?uselibpqcompat=true&sslmode=require",
      ),
    ).toBe(
      "postgres://user:pass@db.prisma.io:5432/postgres?uselibpqcompat=true&sslmode=require",
    );
  });

  it("falls back to DATABASE_URL when it is already a direct postgresql URL", () => {
    const resolved = resolveDirectPostgresUrl({
      DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
    });

    expect(resolved).toBe("postgresql://postgres:postgres@127.0.0.1:54322/postgres");
  });

  it("prefers DATABASE_URL_POOLED for runtime queries when configured", () => {
    const pooled = resolvePooledPostgresUrl({
      POSTGRES_URL: "postgres://direct@db.prisma.io:5432/postgres",
      DATABASE_URL_POOLED: "postgres://pooled@db.prisma.io:5432/postgres?pgbouncer=true",
    });

    expect(pooled).toBe(
      "postgres://pooled@db.prisma.io:5432/postgres?pgbouncer=true",
    );
  });

  it("returns null when only prisma+postgres or empty values are present", () => {
    expect(
      resolveDirectPostgresUrl({
        DATABASE_URL: "prisma+postgres://accelerate.prisma-data.net/?api_key=abc",
      }),
    ).toBeNull();
    expect(resolveDirectPostgresUrl({})).toBeNull();
    expect(isDirectPostgresUrl("postgres://localhost/db")).toBe(true);
    expect(isDirectPostgresUrl("prisma+postgres://accelerate")).toBe(false);
  });

  it("resolves optional read-replica URLs with verify-full SSL normalization", () => {
    expect(resolveReadReplicaPostgresUrl({})).toBeNull();
    expect(
      resolveReadReplicaPostgresUrl({
        DATABASE_REPLICA_URL: "postgres://ro:pw@replica.db.io:5432/app?sslmode=require",
      }),
    ).toBe("postgres://ro:pw@replica.db.io:5432/app?sslmode=verify-full");
  });
});
