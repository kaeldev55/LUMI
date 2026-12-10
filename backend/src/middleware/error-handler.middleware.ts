
import type { ErrorRequestHandler } from "express";

import { sendError } from "../api/response.js";
import { logError } from "../services/error-logger.service.js";

export const errorHandlerMiddleware: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next,
) => {
  if (res.headersSent) {
    return;
  }

  if (
    error instanceof SyntaxError &&
    "body" in error
  ) {
    sendError(
      res,
      400,
      "INVALID_JSON",
      "The request body contains invalid JSON.",
    );
    return;
  }

  if (
    error instanceof Error &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    sendError(
      res,
      413,
      "PAYLOAD_TOO_LARGE",
      "The request body exceeds the allowed size.",
    );
    return;
  }

  logError({
    requestId: res.locals.requestId,
    code: "INTERNAL_SERVER_ERROR",
    statusCode: 500,
    message: "An unexpected server error occurred.",
    error,
  });

  sendError(
    res,
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected server error occurred.",
  );
};
