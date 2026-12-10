
import { Router } from "express";

import { isShuttingDown } from "../lifecycle/server-state.js";
import { sendError, sendSuccess } from "./response.js";

const router = Router();

router.get("/", (_req, res) => {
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
    status: "online",
    version: "0.1.0",
    timestamp: new Date().toISOString(),
  });
});

export default router;
