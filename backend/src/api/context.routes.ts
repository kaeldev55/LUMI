
import { Router } from "express";
import type { Request } from "express";

import { rateLimitMiddleware } from "../security/rate-limit.middleware.js";
import { sessionService } from "../services/session.service.js";

import {
  contextService,
  MAX_CONTEXT_BYTES,
  type WorldContext,
} from "../services/context.service.js";

import {
  sendError,
  sendSuccess,
} from "./response.js";

const router = Router();

function isObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function hasOnlyKeys(
  value: Record<string, unknown>,
  allowed: string[],
): boolean {
  return Object.keys(value).every((key) => allowed.includes(key));
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isValidPosition(value: unknown): boolean {
  if (!isObject(value)) return false;

  if (!hasOnlyKeys(value, ["x", "y", "z"])) return false;

  return (
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    isFiniteNumber(value.z)
  );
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

  if (
    !hasOnlyKeys(value, [
      "player",
      "environment",
      "nearbyEntities",
      "activeNavigation",
    ])
  ) {
    return false;
  }

  if (value.player !== undefined) {
    if (!isObject(value.player)) return false;

    const player = value.player;

    if (
      !hasOnlyKeys(player, [
        "position",
        "dimension",
        "health",
        "hunger",
      ])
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
      (
        typeof player.dimension !== "string" ||
        player.dimension.length > 64
      )
    ) {
      return false;
    }

    if (
      player.health !== undefined &&
      (
        !isFiniteNumber(player.health) ||
        player.health < 0 ||
        player.health > 1000
      )
    ) {
      return false;
    }

    if (
      player.hunger !== undefined &&
      (
        !isFiniteNumber(player.hunger) ||
        player.hunger < 0 ||
        player.hunger > 100
      )
    ) {
      return false;
    }
  }

  if (value.environment !== undefined) {
    if (!isObject(value.environment)) return false;

    const environment = value.environment;

    if (
      !hasOnlyKeys(environment, [
        "biome",
        "weather",
        "time",
      ])
    ) {
      return false;
    }

    for (const key of ["biome", "weather"] as const) {
      if (
        environment[key] !== undefined &&
        (
          typeof environment[key] !== "string" ||
          environment[key].length > 100
        )
      ) {
        return false;
      }
    }

    if (
      environment.time !== undefined &&
      (
        !isFiniteNumber(environment.time) ||
        environment.time < 0 ||
        environment.time > 24000
      )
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
        !hasOnlyKeys(entity, [
          "typeId",
          "name",
          "distance",
        ])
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
        (
          typeof entity.name !== "string" ||
          entity.name.length > 100
        )
      ) {
        return false;
      }

      if (
        entity.distance !== undefined &&
        (
          !isFiniteNumber(entity.distance) ||
          entity.distance < 0 ||
          entity.distance > 10000
        )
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
        !hasOnlyKeys(target, ["label", "x", "y", "z"]) ||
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

router.post("/", rateLimitMiddleware, (req, res) => {
  const clientId = getClientId(req);
  const sessionId = req.body?.sessionId;
  const context = req.body?.context;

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

  if (!validateWorldContext(context)) {
    sendError(
      res,
      400,
      "INVALID_WORLD_CONTEXT",
      "The provided world context is invalid.",
    );
    return;
  }

  const contextSize = Buffer.byteLength(
    JSON.stringify(context),
    "utf8",
  );

  if (contextSize > MAX_CONTEXT_BYTES) {
    sendError(
      res,
      413,
      "WORLD_CONTEXT_TOO_LARGE",
      "World context exceeds the 8 KB limit.",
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

  const stored = contextService.set(sessionId, context);

  sendSuccess(res, 200, {
    sessionId,
    receivedAt: stored.receivedAt,
    expiresAt: stored.expiresAt,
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

  const stored = contextService.get(sessionId);

  if (!stored) {
    sendError(
      res,
      404,
      "CONTEXT_NOT_FOUND",
      "No world context is available for this session.",
    );
    return;
  }

  sendSuccess(res, 200, stored);
});

router.delete("/:sessionId", rateLimitMiddleware, (req, res) => {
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

  contextService.delete(sessionId);

  sendSuccess(res, 200, {
    sessionId,
    deleted: true,
    message: "World context deleted successfully.",
  });
});

export default router;
