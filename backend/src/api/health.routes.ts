
import { Router } from "express";

import { isShuttingDown } from "../lifecycle/server-state.js";
import { sendError, sendSuccess } from "./response.js";

const router = Router();

function sendReadiness(res: Parameters<typeof sendSuccess>[0]): void {
  if (isShuttingDown()) {
    sendError(
      res,
      503,
      "SERVER_SHUTTING_DOWN",
      "LUMI backend is shutting down and is not accepting new work.",
    );

    return;
  }

  sendSuccess(res, 200, {
    service: "LUMI Backend",
    status: "ready",
    version: "0.1.0",
    timestamp: new Date().toISOString(),
  });
}

// Readiness probe
router.get("/", (_req, res) => {
  sendReadiness(res);
});

router.get("/ready", (_req, res) => {
  sendReadiness(res);
});

// Liveness probe remains healthy during graceful shutdown.
router.get("/live", (_req, res) => {
  sendSuccess(res, 200, {
    service: "LUMI Backend",
    status: "alive",
    timestamp: new Date().toISOString(),
  });
});

export default router;
