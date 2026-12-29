import { disconnectPrismaClients } from "@/lib/prisma";

export function registerGracefulShutdown(): void {
  const globalState = globalThis as typeof globalThis & {
    __mksShutdownRegistered?: boolean;
  };
  if (globalState.__mksShutdownRegistered) return;
  globalState.__mksShutdownRegistered = true;

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info(`[shutdown] Received ${signal}, draining database pools...`);
    await Promise.race([
      disconnectPrismaClients(),
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]);
    process.exit(0);
  };

  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));
}
