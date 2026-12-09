
import { Router } from "express";
import type { Request, Response } from "express";

import { sessionService } from "../services/session.service.js";

import {
  contextService,
  MAX_CONTEXT_BYTES,
  type WorldContext,
} from "../services/context.service.js";

import { rateLimitMiddleware } from "../security/rate-limit.middleware.js";

const router = Router();

function isObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isValidPosition(value: unknown): boolean {
  if (!isObject(value)) return false;

  return (
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    isFiniteNumber(value.z)
  );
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

function validateWorldContext(value: unknown): value is WorldContext {
  if (!isObject(value)) return false;

  const allowedKeys = [
    "player",
    "environment",
    "nearbyEntities",
    "activeNavigation",
  ];

  if (Object.keys(value).some((key) => !allowedKeys.includes(key))) {
    return false;
  }

  if (value.player !== undefined) {
    if (!isObject(value.player)) return false;

    const player = value.player;

    if (
      Object.keys(player).some(
        (key) => !["position", "dimension", "health", "hunger"].includes(key),
      )
    ) {
      return false;
    }

    if (
      player.position !== undefined &&
      !isValidPosition(player.position)
    ) {
      return false;
    }

    if (
      player.dimension !== undefined &&
      (typeof player.dimension !== "string" ||
        player.dimension.length > 64)
    ) {
      return false;
    }

    if (
      player.health !== undefined &&
      (!isFiniteNumber(player.health) ||
        player.health < 0 ||
        player.health > 1000)
    ) {
      return false;
    }

    if (
      player.hunger !== undefined &&
      (!isFiniteNumber(player.hunger) ||
        player.hunger < 0 ||
        player.hunger > 100)
    ) {
      return false;
    }
  }

  if (value.environment !== undefined) {
    if (!isObject(value.environment)) return false;

    const environment = value.environment;

    if (
      Object.keys(environment).some(
        (key) => !["biome", "weather", "time"].includes(key),
      )
    ) {
      return false;
    }

    for (const key of ["biome", "weather"] as const) {
      if (
        environment[key] !== undefined &&
        (typeof environment[key] !== "string" ||
          environment[key].length > 100)
      ) {
        return false;
      }
    }

    if (
      environment.time !== undefined &&
      (!isFiniteNumber(environment.time) ||
        environment.time < 0 ||
        environment.time > 24000)
    ) {
      return false;
    }
  }

  if (value.nearbyEntities !== undefined) {
    if (
      !Array.isArray(value.nearbyEntities) ||
      value.nearbyEntities.length > 20
    ) {
      return false;
    }

    for (const entity of value.nearbyEntities) {
      if (!isObject(entity)) return false;

      if (
        Object.keys(entity).some(
          (key) => !["typeId", "name", "distance"].includes(key),
        )
      ) {
        return false;
      }

      if (
        typeof entity.typeId !== "string" ||
        entity.typeId.length === 0 ||
        entity.typeId.length > 128
      ) {
        return false;
      }

      if (
        entity.name !== undefined &&
        (typeof entity.name !== "string" ||
          entity.name.length > 100)
      ) {
        return false;
      }

      if (
        entity.distance !== undefined &&
        (!isFiniteNumber(entity.distance) ||
          entity.distance < 0 ||
          entity.distance > 10000)
      ) {
        return false;
      }
    }
  }

  if (value.activeNavigation !== undefined) {
    if (value.activeNavigation !== null) {
      const target = value.activeNavigation;

      if (
        !isObject(target) ||
        Object.keys(target).some(
          (key) => !["label", "x", "y", "z"].includes(key),
        ) ||
        typeof target.label !== "string" ||
        target.label.length === 0 ||
        target.label.length > 100 ||
        !isFiniteNumber(target.x) ||
        !isFiniteNumber(target.y) ||
        !isFiniteNumber(target.z)
      ) {
        return false;
      }
    }
  }

  return true;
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

router.post(
  "/",
  rateLimitMiddleware,
  (req: Request, res: Response) => {
    const clientId = getClientId(req);
    const sessionId = req.body?.sessionId;
    const context = req.body?.context;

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

    if (!validateWorldContext(context)) {
      res.status(400).json({
        success: false,
        error: {
          code: "INVALID_WORLD_CONTEXT",
          message: "The provided world context is invalid.",
        },
      });
      return;
    }

    const contextSize = Buffer.byteLength(
      JSON.stringify(context),
      "utf8",
    );

    if (contextSize > MAX_CONTEXT_BYTES) {
      res.status(413).json({
        success: false,
        error: {
          code: "CONTEXT_TOO_LARGE",
          message: "World context cannot exceed 8 KB.",
        },
      });
      return;
    }

    const session = sessionService.get(sessionId, clientId);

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

    const stored = contextService.set(sessionId, context);

    res.status(200).json({
      success: true,
      data: {
        sessionId,
        receivedAt: stored.receivedAt,
        expiresAt: stored.expiresAt,
      },
    });
  },
);

router.get("/:sessionId", (req: Request, res: Response) => {
  const clientId = getClientId(req);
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

  const session = sessionService.get(sessionId, clientId);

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

  const stored = contextService.get(sessionId);

  if (!stored) {
    res.status(404).json({
      success: false,
      error: {
        code: "CONTEXT_NOT_FOUND",
        message: "No fresh world context is available.",
      },
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: stored,
  });
});

router.delete("/:sessionId", (req: Request, res: Response) => {
  const clientId = getClientId(req);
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

  const session = sessionService.get(sessionId, clientId);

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

  contextService.delete(sessionId);

  res.status(200).json({
    success: true,
    message: "World context deleted successfully.",
  });
});

export default router;
