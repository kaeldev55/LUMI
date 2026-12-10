
import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";

import { getPort } from "./config/env.js";
import { validateStartupConfig } from "./config/startup-validation.js";

import healthRoutes from "./api/health.routes.js";
import chatRoutes from "./api/chat.routes.js";
import sessionRoutes from "./api/session.routes.js";
import contextRoutes from "./api/context.routes.js";

import { sendError, sendSuccess } from "./api/response.js";

import { corsMiddleware } from "./middleware/cors.middleware.js";
import { shutdownGuard } from "./middleware/shutdown-guard.js";
import { requestIdMiddleware } from "./middleware/request-id.middleware.js";
import { requestLoggerMiddleware } from "./middleware/request-logger.middleware.js";

import { registerGracefulShutdown } from "./lifecycle/graceful-shutdown.js";
import { runStartupValidation } from "./lifecycle/startup.js";
import { registerServerErrorHandlers } from "./lifecycle/server-errors.js";
import { configureHttpServer } from "./lifecycle/http-server-config.js";

import { logError } from "./services/error-logger.service.js";

// Startup validation
const startupValid = runStartupValidation(
  validateStartupConfig,
);

if (!startupValid) {
  process.exitCode = 1;
  throw new Error("LUMI startup validation failed.");
}

const app = express();
const PORT = getPort();

app.disable("x-powered-by");

// Security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Request tracking
app.use(requestIdMiddleware);
app.use(requestLoggerMiddleware);

// CORS
app.use(corsMiddleware);

// HTTP method validation
app.use((req: Request, res: Response, next: NextFunction) => {
  const allowedMethods = ["GET", "POST", "DELETE", "OPTIONS"];

  if (!allowedMethods.includes(req.method)) {
    sendError(
      res,
      405,
      "METHOD_NOT_ALLOWED",
      "This HTTP method is not supported.",
    );
    return;
  }

  next();
});

// JSON body parser
app.use(
  express.json({
    limit: "16kb",
    strict: true,
  }),
);

// Content type validation
app.use((req: Request, res: Response, next: NextFunction) => {
  if (
    !req.is("application/json") &&
    ["POST", "PUT", "PATCH"].includes(req.method)
  ) {
    sendError(
      res,
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Content-Type must be application/json.",
    );
    return;
  }

  next();
});

// Client ID validation
app.use((req: Request, res: Response, next: NextFunction) => {
  const clientId = req.header("x-lumi-client-id");

  if (clientId !== undefined) {
    const validClientId =
      /^[a-zA-Z0-9_-]{8,64}$/.test(clientId);

    if (!validClientId) {
      sendError(
        res,
        400,
        "INVALID_CLIENT_ID",
        "The client identifier format is invalid.",
      );
      return;
    }
  }

  next();
});

// Session ID validation
app.use((req: Request, res: Response, next: NextFunction) => {
  const sessionId = req.header("x-lumi-session-id");

  if (sessionId !== undefined) {
    const validSessionId =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        sessionId,
      );

    if (!validSessionId) {
      sendError(
        res,
        400,
        "INVALID_SESSION_ID",
        "The session identifier format is invalid.",
      );
      return;
    }
  }

  next();
});

// Root endpoint
app.get("/", (_req: Request, res: Response) => {
  sendSuccess(res, 200, {
    service: "LUMI Backend",
    status: "online",
    version: "0.1.0",
  });
});

// Health endpoints
app.use("/v1/health", healthRoutes);

// Shutdown guard
app.use("/v1", shutdownGuard);

// API routes
app.use("/v1/chat", chatRoutes);
app.use("/v1/sessions", sessionRoutes);
app.use("/v1/context", contextRoutes);

// Not found handler
app.use((req: Request, res: Response) => {
  sendError(
    res,
    404,
    "NOT_FOUND",
    `Route ${req.method} ${req.path} was not found.`,
  );
});

// Central error handler
app.use(
  (
    error: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction,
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
  },
);

// Start HTTP server
const server = app.listen(PORT, () => {
  console.info(
    `[LUMI] Backend listening on port ${PORT}`,
  );
});

// Configure HTTP limits
configureHttpServer(server);

// Register lifecycle handlers
registerServerErrorHandlers(server, PORT);
registerGracefulShutdown(server);
