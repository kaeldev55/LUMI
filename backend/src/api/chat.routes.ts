
import { Router } from "express";
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { rateLimitMiddleware } from "../security/rate-limit.middleware.js";
import { quotaMiddleware } from "../security/quota.middleware.js";
import {
  generateAIResponse,
  getAIProvider,
} from "../ai/model.service.js";

const router = Router();

function validateChatRequest(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const message = req.body?.message;

  if (
    typeof message !== "string" ||
    message.trim().length === 0
  ) {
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

function requireAIProvider(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!getAIProvider()) {
    res.status(503).json({
      success: false,
      error: {
        code: "AI_PROVIDER_NOT_CONFIGURED",
        message: "The LUMI AI provider is not configured.",
      },
    });
    return;
  }

  next();
}

router.post(
  "/",
  validateChatRequest,
  requireAIProvider,
  rateLimitMiddleware,
  quotaMiddleware,
  async (_req, res) => {
    try {
      const message = res.locals.lumiMessage as string;

      const result = await generateAIResponse(message);

      res.status(200).json({
        success: true,
        data: {
          message: result.content,
          model: result.model,
          provider: result.provider,
        },
      });
    } catch (error) {
      console.error(
        "[LUMI] AI request failed:",
        error instanceof Error ? error.message : "Unknown error",
      );

      res.status(502).json({
        success: false,
        error: {
          code: "AI_PROVIDER_ERROR",
          message: "LUMI could not get a response from its AI provider.",
        },
      });
    }
  },
);

export default router;
