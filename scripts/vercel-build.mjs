import { execSync } from "node:child_process";

function hasDirectPostgresUrl() {
  const candidates = [
    process.env.DIRECT_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL,
  ];
  return candidates.some((value) => {
    if (typeof value !== "string") return false;
    const trimmed = value.trim();
    return (
      trimmed.startsWith("postgres://") || trimmed.startsWith("postgresql://")
    );
  });
}

function run(command) {
  console.log(`\n> ${command}`);
  execSync(command, { stdio: "inherit" });
}

run("npx prisma generate");

if (hasDirectPostgresUrl()) {
  console.log("\n[vercel-build] Direct Postgres connection detected. Running migrations & idempotent seed...");
  run("npx prisma migrate deploy");
  run("node scripts/run-seed.mjs");
} else {
  console.log(
    "\n[vercel-build] No direct postgres:// / postgresql:// URL found in env; skipping prisma migrate deploy.",
  );
}

run("npx next build");
