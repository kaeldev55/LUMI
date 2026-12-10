
import type { Server } from "node:http";

export function registerServerErrorHandlers(
  server: Server,
  port: number,
): void {
  server.on("error", (error: NodeJS.ErrnoException) => {
    const code = error.code ?? "UNKNOWN";

    if (code === "EADDRINUSE") {
      console.error(
        `[LUMI] Port ${port} is already in use. Choose another port.`,
      );
    } else if (code === "EACCES") {
      console.error(
        `[LUMI] Permission denied while trying to use port ${port}.`,
      );
    } else {
      console.error(
        `[LUMI] HTTP server error (${code}):`,
        error.message,
      );
    }

    process.exitCode = 1;
  });
}
