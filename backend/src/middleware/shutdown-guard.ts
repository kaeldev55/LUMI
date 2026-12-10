
import type { Request, Response, NextFunction } from "express";

import { isShuttingDown } from "../lifecycle/server-state.js";
import { sendError } from "../api/response.js";

export function shutdownGuard(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!isShuttingDown()) {
    next();
    return;
  }

  res.setHeader("Connection", "close");

  sendError(
    res,
    503,
    "SERVER_SHUTTING_DOWN",
    "LUMI backend is shutting down. Please retry later.",
  );
}
