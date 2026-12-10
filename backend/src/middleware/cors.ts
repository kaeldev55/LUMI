
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { sendError } from "../api/response.js";

const ALLOWED_HEADERS = [
  "content-type",
  "x-lumi-client-id",
];

function getAllowedMethods(path: string): string[] | null {
  const normalizedPath = path.replace(/\/+$/, "") || "/";

  if (
    normalizedPath === "/" ||
    normalizedPath === "/v1/health"
  ) {
    return ["GET", "HEAD"];
  }

  if (normalizedPath === "/v1/chat") {
    return ["POST"];
  }

  if (
    normalizedPath === "/v1/session" ||
    normalizedPath === "/v1/context"
  ) {
    return ["POST"];
  }

  if (
    /^\/v1\/session\/[^/]+$/.test(normalizedPath) ||
    /^\/v1\/context\/[^/]+$/.test(normalizedPath)
  ) {
    return ["GET", "HEAD", "DELETE"];
  }

  return null;
}

function getAllowedOrigins(): Set<string> {
  const configured = process.env.LUMI_CORS_ORIGINS ?? "";

  return new Set(
    configured
      .split(",")
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0),
  );
}

export function corsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const origin = req.header("Origin");

  // Native clients generally do not send Origin.
  if (!origin) {
    next();
    return;
  }

  const allowedOrigins = getAllowedOrigins();

  if (!allowedOrigins.has(origin)) {
    sendError(
      res,
      403,
      "CORS_ORIGIN_DENIED",
      "This origin is not allowed to access the LUMI API.",
    );
    return;
  }

  res.vary("Origin");
  res.setHeader("Access-Control-Allow-Origin", origin);

  if (req.method === "OPTIONS") {
    const requestedMethod = req.header(
      "Access-Control-Request-Method",
    )?.toUpperCase();

    const requestedHeaders = (
      req.header("Access-Control-Request-Headers") ?? ""
    )
      .split(",")
      .map((header) => header.trim().toLowerCase())
      .filter(Boolean);

    const allowedMethods = getAllowedMethods(req.path);

    if (!allowedMethods) {
      sendError(
        res,
        404,
        "CORS_ROUTE_NOT_FOUND",
        "The requested endpoint does not exist.",
      );
      return;
    }

    if (
      !requestedMethod ||
      !allowedMethods.includes(requestedMethod)
    ) {
      res.setHeader("Allow", allowedMethods.join(", "));

      sendError(
        res,
        405,
        "CORS_METHOD_DENIED",
        "The requested HTTP method is not allowed.",
      );
      return;
    }

    const hasDisallowedHeader = requestedHeaders.some(
      (header) => !ALLOWED_HEADERS.includes(header),
    );

    if (hasDisallowedHeader) {
      sendError(
        res,
        403,
        "CORS_HEADER_DENIED",
        "The request contains an unsupported header.",
      );
      return;
    }

    res.setHeader(
      "Access-Control-Allow-Methods",
      allowedMethods.join(", "),
    );

    res.setHeader(
      "Access-Control-Allow-Headers",
      ALLOWED_HEADERS.join(", "),
    );

    res.setHeader("Access-Control-Max-Age", "600");

    res.status(204).end();
    return;
  }

  next();
      }
