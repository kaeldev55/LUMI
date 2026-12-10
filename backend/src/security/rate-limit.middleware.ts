
import type { Request, Response, NextFunction } from "express";

import { sendError } from "../api/response.js";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const requests = new Map<string, RateLimitEntry>();

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const MAX_TRACKED_CLIENTS = 10_000;

function cleanupExpired(now: number): void {
  for (const [clientId, entry] of requests) {
    if (now >= entry.resetAt) {
      requests.delete(clientId);
    }
  }
}

export function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const clientId = req.header("x-lumi-client-id");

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

  const now = Date.now();

  let entry = requests.get(clientId);

  if (!entry || now >= entry.resetAt) {
    if (requests.size >= MAX_TRACKED_CLIENTS) {
      cleanupExpired(now);
    }

    if (requests.size >= MAX_TRACKED_CLIENTS) {
      const oldestClientId = requests.keys().next().value;

      if (oldestClientId !== undefined) {
        requests.delete(oldestClientId);
      }
    }

    entry = {
      count: 0,
      resetAt: now + WINDOW_MS,
    };

    requests.set(clientId, entry);
  }

  if (entry.count >= MAX_REQUESTS) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((entry.resetAt - now) / 1000),
    );

    res.setHeader("Retry-After", String(retryAfterSeconds));

    sendError(
      res,
      429,
      "RATE_LIMIT_EXCEEDED",
      "Too many requests. Please try again later.",
      { retryAfterSeconds },
    );
    return;
  }

  entry.count += 1;
  next();
}
