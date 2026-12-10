
import type { Server } from "node:http";

import { markShuttingDown } from "./server-state.js";

const SHUTDOWN_TIMEOUT_MS = 35_000;

export function registerGracefulShutdown(
  server: Server,
): void {
  let shuttingDown = false;

  const shutdown = (signal: NodeJS.Signals): void => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;
    markShuttingDown();

    console.info(
      `[LUMI] Received ${signal}. Starting graceful shutdown...`,
    );

    const timeout = setTimeout(() => {
      console.error(
        "[LUMI] Graceful shutdown timed out. Closing active connections.",
      );

      server.closeAllConnections();
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);

    timeout.unref();

    server.close((error) => {
      clearTimeout(timeout);

      if (error) {
        console.error("[LUMI] Shutdown failed:", error);
        process.exitCode = 1;
        return;
      }

      console.info("[LUMI] Server shutdown completed.");
      process.exitCode = 0;
    });
  };

  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}
