import type { Request, Response, NextFunction } from "express";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const requests = new Map<string, RateLimitEntry>();

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;

export function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const clientId = req.header("x-lumi-client-id");

  if (!clientId || clientId.length > 128) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_CLIENT_ID",
        message: "A valid LUMI client ID is required.",
      },
    });
    return;
  }

  const now = Date.now();
  let entry = requests.get(clientId);

  if (!entry || now >= entry.resetAt) {
    entry = {
      count: 0,
      resetAt: now + WINDOW_MS,
    };

    requests.set(clientId, entry);
  }

  if (entry.count >= MAX_REQUESTS) {
    res.setHeader(
      "Retry-After",
      String(Math.ceil((entry.resetAt - now) / 1000)),
    );

    res.status(429).json({
      success: false,
      error: {
        code: "RATE_LIMIT_EXCEEDED",
        message: "Too many requests. Please try again later.",
      },
    });
    return;
  }

  entry.count += 1;
  next();
}
