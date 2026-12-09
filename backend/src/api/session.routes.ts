
import { Router } from "express";
import type { Request } from "express";

import { rateLimitMiddleware } from "../security/rate-limit.middleware.js";
import { sessionService } from "../services/session.service.js";

const router = Router();

function getClientId(value: unknown): string | null {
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

router.post(
  "/",
  rateLimitMiddleware,
  (req, res) => {
    const clientId = getClientId(
      req.header("x-lumi-client-id"),
    );

    if (!clientId) {
      res.status(400).json({
        success: false,
        error: {
          code: "INVALID_CLIENT_ID",
          message: "A valid LUMI client ID is required.",
        },
      });
      return;
    }

    const session = sessionService.create(clientId);

    res.status(201).json({
      success: true,
      data: {
        sessionId: session.id,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
      },
    });
  },
);

router.get("/:sessionId", (req, res) => {
  const clientId = getClientId(
    req.header("x-lumi-client-id"),
  );

  const sessionId = getSessionId(req);

  if (!clientId) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_CLIENT_ID",
        message: "A valid LUMI client ID is required.",
      },
    });
    return;
  }

  if (!sessionId) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_SESSION_ID",
        message: "A valid session ID is required.",
      },
    });
    return;
  }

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

  res.status(200).json({
    success: true,
    data: {
      sessionId: session.id,
      messageCount: session.messages.length,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      expiresAt: session.expiresAt,
    },
  });
});

router.delete("/:sessionId", (req, res) => {
  const clientId = getClientId(
    req.header("x-lumi-client-id"),
  );

  const sessionId = getSessionId(req);

  if (!clientId) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_CLIENT_ID",
        message: "A valid LUMI client ID is required.",
      },
    });
    return;
  }

  if (!sessionId) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_SESSION_ID",
        message: "A valid session ID is required.",
      },
    });
    return;
  }

  const deleted = sessionService.delete(
    sessionId,
    clientId,
  );

  if (!deleted) {
    res.status(404).json({
      success: false,
      error: {
        code: "SESSION_NOT_FOUND",
        message: "Session does not exist or has expired.",
      },
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: "Session and associated context deleted successfully.",
  });
});

export default router;
