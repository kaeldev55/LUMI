
import { Router } from "express";
import type { Request, Response, NextFunction } from "express";

import { rateLimitMiddleware } from "../security/rate-limit.middleware.js";
import { quotaMiddleware } from "../security/quota.middleware.js";

const router = Router();

function validateChatRequest(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const message = req.body?.message;

  if (typeof message !== "string" || message.trim().length === 0) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_MESSAGE",
        message: "A non-empty message is required.",
      },
    });
    return;
  }

  if (message.trim().length > 2000) {
    res.status(400).json({
      success: false,
      error: {
        code: "MESSAGE_TOO_LONG",
        message: "Message cannot exceed 2000 characters.",
      },
    });
    return;
  }

  res.locals.lumiMessage = message.trim();

  next();
}

router.post(
  "/",
  validateChatRequest,
  rateLimitMiddleware,
  quotaMiddleware,
  (_req, res) => {
    res.status(501).json({
      success: false,
      error: {
        code: "AI_PROVIDER_NOT_CONFIGURED",
        message: "The LUMI AI provider has not been configured yet.",
      },
    });
  },
);

export default router;
