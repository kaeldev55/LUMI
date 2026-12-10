
import { Router } from "express";
import type { Request } from "express";

import { rateLimitMiddleware } from "../security/rate-limit.middleware.js";
import { sessionService } from "../services/session.service.js";

import {
  sendError,
  sendSuccess,
} from "./response.js";

const router = Router();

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

function getSessionId(req: Request): string | null {
  const value = req.params.sessionId;

  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 128
  ) {
    return null;
  }

  return value;
}

router.post("/", rateLimitMiddleware, (req, res) => {
  const clientId = getClientId(req);

  if (!clientId) {
    sendError(
      res,
      400,
      "INVALID_CLIENT_ID",
      "A valid LUMI client ID is required.",
    );
    return;
  }

  const session = sessionService.create(clientId);

  sendSuccess(res, 201, {
    sessionId: session.id,
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
  });
});

router.get("/:sessionId", rateLimitMiddleware, (req, res) => {
  const clientId = getClientId(req);
  const sessionId = getSessionId(req);

  if (!clientId) {
    sendError(
      res,
      400,
      "INVALID_CLIENT_ID",
      "A valid LUMI client ID is required.",
    );
    return;
  }

  if (!sessionId) {
    sendError(
      res,
      400,
      "INVALID_SESSION_ID",
      "A valid session ID is required.",
    );
    return;
  }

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

  sendSuccess(res, 200, {
    sessionId: session.id,
    messageCount: session.messages.length,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    expiresAt: session.expiresAt,
  });
});

router.delete(
  "/:sessionId",
  rateLimitMiddleware,
  async (req, res) => {
    const clientId = getClientId(req);
    const sessionId = getSessionId(req);

    if (!clientId) {
      sendError(
        res,
        400,
        "INVALID_CLIENT_ID",
        "A valid LUMI client ID is required.",
      );
      return;
    }

    if (!sessionId) {
      sendError(
        res,
        400,
        "INVALID_SESSION_ID",
        "A valid session ID is required.",
      );
      return;
    }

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

        const deleted = sessionService.delete(
          sessionId,
          clientId,
        );

        if (!deleted) {
          sendError(
            res,
            404,
            "SESSION_NOT_FOUND",
            "Session does not exist or has expired.",
          );
          return;
        }

        sendSuccess(res, 200, {
          sessionId,
          deleted: true,
          message: "Session and associated context deleted successfully.",
        });
      },
    );
  },
);

export default router;
