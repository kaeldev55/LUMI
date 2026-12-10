
import { Router } from "express";
import type { Request, Response, NextFunction } from "express";

import {
  getAIProvider,
  generateAIResponse,
} from "../ai/model.service.js";

import {
  AIProviderError,
} from "../ai/provider.adapter.js";

import type { ChatSession } from "../services/session.service.js";
import { sessionService } from "../services/session.service.js";

import { contextService } from "../services/context.service.js";

import { rateLimitMiddleware } from "../security/rate-limit.middleware.js";
import { quotaMiddleware } from "../security/quota.middleware.js";

import {
  sendError,
  sendSuccess,
} from "./response.js";

const router = Router();

function validateChatRequest(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const clientId = req.header("x-lumi-client-id");
  const { sessionId, message } = req.body ?? {};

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

  if (
    typeof sessionId !== "string" ||
    sessionId.length === 0 ||
    sessionId.length > 128
  ) {
    sendError(
      res,
      400,
      "INVALID_SESSION_ID",
      "A valid session ID is required.",
    );
    return;
  }

  if (
    typeof message !== "string" ||
    message.trim().length === 0 ||
    message.length > 2000
  ) {
    sendError(
      res,
      400,
      "INVALID_MESSAGE",
      "Message must contain 1 to 2000 characters.",
    );
    return;
  }

  req.body.message = message.trim();
  next();
}

function requireSession(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const clientId = req.header("x-lumi-client-id")!;
  const sessionId = req.body.sessionId as string;

  const session = sessionService.get(sessionId, clientId);

  if (!session) {
    sendError(
      res,
      404,
      "SESSION_NOT_FOUND",
      "Session does not exist or has expired.",
    );
    return;
  }

  res.locals.lumiSession = session;
  next();
}

function requireAIProvider(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    if (!getAIProvider()) {
      sendError(
        res,
        503,
        "AI_PROVIDER_NOT_CONFIGURED",
        "LUMI AI provider is not configured.",
      );
      return;
    }

    next();
  } catch {
    sendError(
      res,
      503,
      "AI_PROVIDER_CONFIGURATION_ERROR",
      "LUMI AI provider configuration is invalid.",
    );
  }
}

router.post(
  "/",
  validateChatRequest,
  requireSession,
  requireAIProvider,
  rateLimitMiddleware,
  quotaMiddleware,
  async (req: Request, res: Response): Promise<void> => {
    const initialSession = res.locals.lumiSession as ChatSession;
    const sessionId = initialSession.id;
    const clientId = req.header("x-lumi-client-id")!;
    const message = req.body.message as string;

    await sessionService.runExclusive(
      sessionId,
      async () => {
        const session = sessionService.get(
          sessionId,
          clientId,
        );

        if (!session) {
          sendError(
            res,
            404,
            "SESSION_NOT_FOUND",
            "Session does not exist or has expired.",
          );
          return;
        }

        const storedContext = contextService.get(session.id);
        const worldContext = storedContext?.context ?? null;

        const history = [
          ...session.messages,
          {
            role: "user" as const,
            content: message,
          },
        ];

        try {
          const aiResponse = await generateAIResponse(
            history,
            worldContext,
          );

          const savedSession = sessionService.addMessages(
            session.id,
            clientId,
            [
              {
                role: "user",
                content: message,
              },
              {
                role: "assistant",
                content: aiResponse.content,
              },
            ],
          );

          if (!savedSession) {
            sendError(
              res,
              404,
              "SESSION_NOT_FOUND",
              "Session expired while processing the request.",
            );
            return;
          }

          sendSuccess(res, 200, {
            sessionId: session.id,
            reply: aiResponse.content,
            model: aiResponse.model,
            provider: aiResponse.provider,
            worldContextAvailable: worldContext !== null,
            worldContextReceivedAt:
              storedContext?.receivedAt ?? null,
          });
        } catch (error) {
          console.error("[LUMI] AI request failed:", error);

          if (error instanceof AIProviderError) {
            const isTimeout =
              error.code === "AI_PROVIDER_TIMEOUT";

            sendError(
              res,
              isTimeout ? 504 : 502,
              error.code,
              isTimeout
                ? "The AI provider took too long to respond."
                : "The AI provider returned an error.",
            );
            return;
          }

          sendError(
            res,
            502,
            "AI_PROVIDER_ERROR",
            "The AI provider could not complete the request.",
          );
        }
      },
    );
  },
);

export default router;
