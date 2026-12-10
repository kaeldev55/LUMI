
import type { Request, Response, NextFunction } from "express";

import { quotaService } from "../services/quota.service.js";
import { sendError } from "../api/response.js";

export function quotaMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const clientId = req.header("x-lumi-client-id");

  if (
    typeof clientId !== "string" ||
    clientId.length === 0 ||
    clientId.length > 128
  ) {
    sendError(
      res,
      400,
      "INVALID_CLIENT_ID",
      "A valid LUMI client ID is required.",
    );
    return;
  }

  const result = quotaService.consume(clientId);

  res.setHeader(
    "X-LUMI-Requests-Remaining",
    String(result.user.requestsRemaining),
  );

  res.setHeader(
    "X-LUMI-Global-Requests-Remaining",
    String(result.global.requestsRemaining),
  );

  if (!result.allowed) {
    sendError(
      res,
      429,
      result.reason ?? "QUOTA_EXCEEDED",
      "LUMI request quota exceeded.",
      {
        user: {
          requestsUsed: result.user.requestsUsed,
          requestsRemaining: result.user.requestsRemaining,
          limit: result.user.limit,
        },
        global: {
          requestsUsed: result.global.requestsUsed,
          requestsRemaining: result.global.requestsRemaining,
          limit: result.global.limit,
        },
      },
    );
    return;
  }

  res.locals.lumiClientId = clientId;
  res.locals.lumiQuota = result;

  next();
}
