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

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function runWithRetry(command, { retries = 3, delayMs = 4000 } = {}) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      run(command);
      return;
    } catch (error) {
      if (attempt === retries) throw error;
      console.warn(
        `[vercel-build] "${command}" failed on attempt ${attempt}/${retries}. Retrying in ${delayMs / 1000}s...`,
      );
      sleepSync(delayMs);
    }
  }
}

run("npx prisma generate");

if (hasDirectPostgresUrl()) {
  console.log(
    "\n[vercel-build] Direct Postgres connection detected. Running migrations & idempotent seed...",
  );
  runWithRetry("npx prisma migrate deploy", { retries: 3, delayMs: 4000 });
  runWithRetry("node scripts/run-seed.mjs", { retries: 3, delayMs: 3000 });
} else {
  console.log(
    "\n[vercel-build] No direct postgres:// / postgresql:// URL found in env; skipping prisma migrate deploy.",
  );
}

run("npx next build");
