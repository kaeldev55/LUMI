import type { Request, Response, NextFunction } from "express";
import { quotaService } from "../services/quota.service.js";

export function quotaMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const clientId = req.header("x-lumi-client-id");

  if (!clientId || clientId.length > 128) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_CLIENT_ID",
        message: "A valid LUMI client ID is required.",
      },
    });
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
    res.status(429).json({
      success: false,
      error: {
        code: result.reason,
        message: "LUMI request quota exceeded.",
      },
      quota: result,
    });
    return;
  }

  res.locals.lumiClientId = clientId;
  res.locals.lumiQuota = result;

  next();
}
