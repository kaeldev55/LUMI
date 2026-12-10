
import type {
  Request,
  Response,
  NextFunction,
} from "express";

export function requestLoggerMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const startedAt = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - startedAt;
    const requestId = res.locals.requestId ?? "unknown";

    console.info({
      level: "info",
      type: "http_request",
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: duration,
      timestamp: new Date().toISOString(),
    });
  });

  next();
}
