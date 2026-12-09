import type {
  ErrorRequestHandler,
  Request,
  Response,
  NextFunction,
} from "express";

export const notFoundHandler = (
  _req: Request,
  res: Response,
): void => {
  res.status(404).json({
    success: false,
    error: {
      code: "ROUTE_NOT_FOUND",
      message: "The requested endpoint does not exist.",
    },
  });
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (res.headersSent) {
    return;
  }

  const err = error as {
    status?: number;
    statusCode?: number;
    type?: string;
  };

  if (err.type === "entity.parse.failed") {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "The request body contains invalid JSON.",
      },
    });
    return;
  }

  if (err.type === "entity.too.large") {
    res.status(413).json({
      success: false,
      error: {
        code: "REQUEST_TOO_LARGE",
        message: "The request body exceeds the allowed size.",
      },
    });
    return;
  }

  console.error("[LUMI] Unhandled server error:", error);

  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected server error occurred.",
    },
  });
};
