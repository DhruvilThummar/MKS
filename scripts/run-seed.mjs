import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { rm } from "node:fs/promises";
import path from "node:path";

const outfile = path.join(process.cwd(), ".prisma-seed.bundle.mjs");

try {
  await build({
    entryPoints: [path.join(process.cwd(), "prisma", "seed.ts")],
    outfile,
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node22",
    packages: "external",
    banner: {
      js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
    },
  });

  execFileSync(process.execPath, [outfile], { stdio: "inherit" });
} finally {
  await rm(outfile, { force: true }).catch(() => {});
}
