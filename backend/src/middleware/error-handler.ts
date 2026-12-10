
import type {
  ErrorRequestHandler,
  Request,
  Response,
  NextFunction,
} from "express";

import { sendError } from "../api/response.js";

export const notFoundHandler = (
  _req: Request,
  res: Response,
): void => {
  sendError(
    res,
    404,
    "ROUTE_NOT_FOUND",
    "The requested endpoint does not exist.",
  );
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const err = error as {
    status?: number;
    statusCode?: number;
    type?: string;
  };

  if (err.type === "entity.parse.failed") {
    sendError(
      res,
      400,
      "INVALID_JSON",
      "The request body contains invalid JSON.",
    );
    return;
  }

  if (err.type === "entity.too.large") {
    sendError(
      res,
      413,
      "REQUEST_TOO_LARGE",
      "The request body exceeds the allowed size.",
    );
    return;
  }

  if (
    err.type === "encoding.unsupported" ||
    err.type === "charset.unsupported"
  ) {
    sendError(
      res,
      415,
      "UNSUPPORTED_CONTENT_ENCODING",
      "The request uses an unsupported content encoding or character set.",
    );
    return;
  }

  console.error("[LUMI] Unhandled server error:", error);

  sendError(
    res,
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected server error occurred.",
  );
};
