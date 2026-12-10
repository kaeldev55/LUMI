
import { randomUUID } from "node:crypto";
import type {
  Request,
  Response,
  NextFunction,
} from "express";

const REQUEST_ID_PATTERN =
  /^[a-zA-Z0-9_-]{8,64}$/;

export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const incomingId = req.header("x-request-id");

  const requestId =
    incomingId && REQUEST_ID_PATTERN.test(incomingId)
      ? incomingId
      : randomUUID();

  res.setHeader("X-Request-ID", requestId);

  res.locals.requestId = requestId;

  next();
}
