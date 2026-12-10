
import { Router } from "express";
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  AIProviderError,
} from "../ai/provider.adapter.js";

import {
  generateAIResponse,
  getAIProvider,
} from "../ai/model.service.js";

import {
  sessionService,
} from "../services/session.service.js";

import {
  contextService,
} from "../services/context.service.js";

import {
  rateLimitMiddleware,
} from "../security/rate-limit.middleware.js";

import {
  quotaMiddleware,
} from "../security/quota.middleware.js";

import {
  sendError,
  sendSuccess,
} from "./response.js";

const router = Router();

const MAX_MESSAGE_LENGTH = 2000;

interface ChatInput {
  sessionId: string;
  clientId: string;
  message: string;
}

function getClientId(req: Request): string | null {
  const value = req.header("x-lumi-client-id");

  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 128
  ) {
    return null;
  }

  return value;
}

function validateChatRequest(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const clientId = getClientId(req);
  const sessionId = req.body?.sessionId;
  const rawMessage = req.body?.message;

  if (!clientId) {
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
    typeof rawMessage !== "string" ||
    rawMessage.trim().length === 0
  ) {
    sendError(
      res,
      400,
      "INVALID_MESSAGE",
      "Message must not be empty.",
    );
    return;
  }

  const message = rawMessage.trim();

  if (message.length > MAX_MESSAGE_LENGTH) {
    sendError(
      res,
      413,
      "MESSAGE_TOO_LONG",
      "Message exceeds the 2000 character limit.",
    );
    return;
  }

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

  res.locals.lumiChatInput = {
    sessionId,
    clientId,
    message,
  } satisfies ChatInput;

  next();
}

function ensureAIProvider(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const provider = getAIProvider();

    if (!provider) {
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

async function processChat(
  req: Request,
  res: Response,
): Promise<void> {
  const input = res.locals.lumiChatInput as
    | ChatInput
    | undefined;

  if (!input) {
    sendError(
      res,
      500,
      "CHAT_REQUEST_STATE_ERROR",
      "Could not process the chat request.",
    );
    return;
  }

  try {
    await sessionService.runExclusive(
      input.sessionId,
      async () => {
        const session = sessionService.get(
          input.sessionId,
          input.clientId,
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

        const storedContext = contextService.get(
          input.sessionId,
        );

        const history = [
          ...session.messages,
          {
            role: "user" as const,
            content: input.message,
          },
        ];

        const aiResponse = await generateAIResponse(
          history,
          storedContext?.context ?? null,
        );

        const updatedSession = sessionService.addMessages(
          input.sessionId,
          input.clientId,
          [
            {
              role: "user",
              content: input.message,
            },
            {
              role: "assistant",
              content: aiResponse.content,
            },
          ],
        );

        if (!updatedSession) {
          sendError(
            res,
            404,
            "SESSION_NOT_FOUND",
            "Session expired while processing the request.",
          );
          return;
        }

        sendSuccess(res, 200, {
          sessionId: input.sessionId,
          reply: aiResponse.content,
          model: aiResponse.model,
          provider: aiResponse.provider,
          contextAvailable: storedContext !== null,
          contextReceivedAt:
            storedContext?.receivedAt ?? null,
          messageCount: updatedSession.messages.length,
        });
      },
    );
  } catch (error) {
    if (error instanceof AIProviderError) {
      if (error.code === "AI_PROVIDER_TIMEOUT") {
        sendError(
          res,
          504,
          error.code,
          "LUMI AI provider request timed out.",
        );
        return;
      }

      sendError(
        res,
        502,
        error.code,
        "LUMI could not get a valid response from the AI provider.",
      );
      return;
    }

    sendError(
      res,
      502,
      "AI_REQUEST_FAILED",
      "An unexpected error occurred while processing the AI request.",
    );
  }
}

router.post(
  "/",
  validateChatRequest,
  ensureAIProvider,
  rateLimitMiddleware,
  quotaMiddleware,
  (req, res) => {
    void processChat(req, res);
  },
);

export default router;
