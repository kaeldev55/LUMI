
import type { Response } from "express";

const ALLOWED_ERROR_DETAIL_KEYS = new Set([
  "allowedMethods",
  "retryAfterSeconds",
  "user",
  "global",
  "requestsUsed",
  "requestsRemaining",
  "limit",
]);

function sanitizeErrorDetails(
  value: unknown,
  depth = 0,
): unknown {
  if (depth > 2 || value === null || typeof value !== "object") {
    return undefined;
  }

  if (Array.isArray(value)) {
    return value
      .slice(0, 10)
      .filter(
        (item) =>
          typeof item === "string" &&
          item.length <= 100,
      );
  }

  const prototype = Object.getPrototypeOf(value);

  if (
    prototype !== Object.prototype &&
    prototype !== null
  ) {
    return undefined;
  }

  const result: Record<string, unknown> = {};

  for (const [key, item] of Object.entries(value)) {
    if (!ALLOWED_ERROR_DETAIL_KEYS.has(key)) {
      continue;
    }

    if (
      typeof item === "string" &&
      item.length <= 100
    ) {
      result[key] = item;
      continue;
    }

    if (
      typeof item === "number" &&
      Number.isFinite(item)
    ) {
      result[key] = item;
      continue;
    }

    if (typeof item === "boolean" || item === null) {
      result[key] = item;
      continue;
    }

    if (
      typeof item === "object" &&
      item !== null
    ) {
      const sanitized = sanitizeErrorDetails(
        item,
        depth + 1,
      );

      if (sanitized !== undefined) {
        result[key] = sanitized;
      }
    }
  }

  return result;
}

export function sendSuccess<T>(
  res: Response,
  status: number,
  data: T,
): void {
  res.status(status).json({
    success: true,
    data,
  });
}

export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  const safeDetails =
    details === undefined
      ? undefined
      : sanitizeErrorDetails(details);

  res.status(status).json({
    success: false,
    error: {
      code,
      message,
      ...(safeDetails === undefined
        ? {}
        : { details: safeDetails }),
    },
  });
}
