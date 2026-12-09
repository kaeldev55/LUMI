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

import { sessionService } from "../services/session.service.js";
import { contextService } from "../services/context.service.js";

const router = Router();

function validateChatRequest(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const message = req.body?.message;
  const sessionId = req.body?.sessionId;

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

  if (
    typeof sessionId !== "string" ||
    sessionId.length === 0 ||
    sessionId.length > 128
  ) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_SESSION_ID",
        message: "A valid session ID is required.",
      },
    });
    return;
  }

  res.locals.lumiMessage = message.trim();
  res.locals.lumiSessionId = sessionId;

  next();
}

router.post(
  "/",
  validateChatRequest,
  rateLimitMiddleware,
  quotaMiddleware,
  async (_req: Request, res: Response) => {
    const clientId = res.locals.lumiClientId as string;
    const sessionId = res.locals.lumiSessionId as string;
    const message = res.locals.lumiMessage as string;

    try {
      const session = sessionService.get(
        sessionId,
        clientId,
      );

      if (!session) {
        res.status(404).json({
          success: false,
          error: {
            code: "SESSION_NOT_FOUND",
            message: "Session does not exist or has expired.",
          },
        });
        return;
      }

      const provider = getAIProvider();

      if (!provider) {
        res.status(503).json({
          success: false,
          error: {
            code: "AI_PROVIDER_NOT_CONFIGURED",
            message: "The LUMI AI provider is not configured.",
          },
        });
        return;
      }

      const storedContext = contextService.get(sessionId);
      const worldContext = storedContext?.context ?? null;

      const updatedHistory = [
        ...session.messages,
        {
          role: "user" as const,
          content: message,
        },
      ];

      const result = await generateAIResponse(
        updatedHistory,
        worldContext,
      );

      sessionService.addMessage(sessionId, clientId, {
        role: "user",
        content: message,
      });

      sessionService.addMessage(sessionId, clientId, {
        role: "assistant",
        content: result.content,
      });

      res.status(200).json({
        success: true,
        data: {
          sessionId,
          message: result.content,
          model: result.model,
          provider: result.provider,
          worldContextAvailable: worldContext !== null,
          worldContextReceivedAt: storedContext?.receivedAt ?? null,
        },
      });
    } catch (error) {
      console.error(
        "[LUMI] AI request failed:",
        error instanceof Error
          ? error.message
          : "Unknown error",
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
