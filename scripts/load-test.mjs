/**
 * Lightweight zero-dependency HTTP load test for MKS Fine Jewelry.
 * Usage:
 *   node scripts/load-test.mjs --url=http://127.0.0.1:3000 --concurrency=25 --duration=10
 */

function parseArg(name, fallback) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((arg) => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

const baseUrl = parseArg("url", "http://127.0.0.1:3000").replace(/\/+$/, "");
const concurrency = Math.max(1, Number(parseArg("concurrency", "20")) || 20);
const durationSec = Math.max(1, Number(parseArg("duration", "10")) || 10);
const paths = parseArg("paths", "/,/shop,/collections,/api/health")
  .split(",")
  .map((p) => p.trim())
  .filter(Boolean);

const stopAt = Date.now() + durationSec * 1000;
const latencies = [];
const statusCounts = new Map();
let errors = 0;

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  );
  return Math.round(sorted[idx] * 10) / 10;
}

async function worker(workerId) {
  let step = workerId;
  while (Date.now() < stopAt) {
    const targetPath = paths[step % paths.length];
    step += 1;
    const t0 = performance.now();
    try {
      const res = await fetch(`${baseUrl}${targetPath}`, {
        redirect: "manual",
        headers: { "User-Agent": "MKS-LoadTest/1.0" },
      });
      await res.body?.cancel().catch(() => undefined);
      latencies.push(performance.now() - t0);
      statusCounts.set(res.status, (statusCounts.get(res.status) ?? 0) + 1);
    } catch {
      errors += 1;
    }
  }
}

console.log(
  `Load testing ${baseUrl} (${paths.join(", ")}) with concurrency=${concurrency} for ${durationSec}s...`,
);

const tStart = performance.now();
await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)));
const elapsedSec = Math.max(0.001, (performance.now() - tStart) / 1000);

latencies.sort((a, b) => a - b);
const totalRequests = latencies.length + errors;
const okCount = [...statusCounts.entries()]
  .filter(([status]) => status >= 200 && status < 400)
  .reduce((sum, [, count]) => sum + count, 0);

console.log("\n=== MKS Load Test Report ===");
console.log(`Total requests: ${totalRequests} (${Math.round(totalRequests / elapsedSec)} req/s)`);
console.log(`2xx/3xx responses: ${okCount} (${((okCount / Math.max(1, totalRequests)) * 100).toFixed(2)}%)`);
console.log(`Status counts: ${JSON.stringify(Object.fromEntries(statusCounts))}`);
console.log(`Network errors: ${errors}`);
console.log(
  `Latency ms -> p50: ${percentile(latencies, 50)}, p95: ${percentile(latencies, 95)}, p99: ${percentile(latencies, 99)}, max: ${percentile(latencies, 100)}`,
);

if (errors > 0 || okCount < totalRequests * 0.99) {
  process.exitCode = 1;
}
