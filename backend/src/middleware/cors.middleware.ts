
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { sendError } from "../api/response.js";

const allowedOrigins = new Set(
  (process.env.LUMI_CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

export function corsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const origin = req.headers.origin;

  if (!origin) {
    next();
    return;
  }

  if (!allowedOrigins.has(origin)) {
    sendError(
      res,
      403,
      "CORS_ORIGIN_DENIED",
      "This origin is not allowed.",
    );
    return;
  }

  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, DELETE, OPTIONS",
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, x-lumi-client-id, x-lumi-session-id, x-request-id",
  );

  res.setHeader(
    "Access-Control-Expose-Headers",
    "X-Request-ID",
  );

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  next();
}
