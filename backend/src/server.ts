
import express from "express";

import healthRoutes from "./api/health.routes.js";
import chatRoutes from "./api/chat.routes.js";
import sessionRoutes from "./api/session.routes.js";
import contextRoutes from "./api/context.routes.js";

import {
  notFoundHandler,
  errorHandler,
} from "./middleware/error-handler.js";

import { sendError } from "./api/response.js";
import { corsMiddleware } from "./middleware/cors.js";
import { shutdownGuard } from "./middleware/shutdown-guard.js";

import { getPort } from "./config/env.js";
import { validateStartupConfig } from "./config/startup-validation.js";

import { runStartupValidation } from "./lifecycle/startup.js";
import { registerGracefulShutdown } from "./lifecycle/graceful-shutdown.js";

// Validate startup configuration before creating the server.
const startupValid = runStartupValidation(
  validateStartupConfig,
);

if (!startupValid) {
  process.exitCode = 1;
  throw new Error("LUMI startup validation failed.");
}

const app = express();
const PORT = getPort();

const SESSION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

app.disable("x-powered-by");

// Security headers
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Pragma", "no-cache");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );

  next();
});

// CORS
app.use(corsMiddleware);

// Normalize request paths
function getRequestPath(path: string): string {
  return path.replace(/\/+$/, "") || "/";
}

// HTTP method validation
app.use((req, res, next) => {
  const path = getRequestPath(req.path);
  const method = req.method.toUpperCase();

  let allowedMethods: string[] | null = null;

  if (path === "/" || path === "/v1/health") {
    allowedMethods = ["GET", "HEAD"];
  } else if (path === "/v1/chat") {
    allowedMethods = ["POST"];
  } else if (
    path === "/v1/session" ||
    path === "/v1/context"
  ) {
    allowedMethods = ["POST"];
  } else if (
    /^\/v1\/session\/[^/]+$/.test(path) ||
    /^\/v1\/context\/[^/]+$/.test(path)
  ) {
    allowedMethods = ["GET", "HEAD", "DELETE"];
  }

  if (!allowedMethods) {
    next();
    return;
  }

  if (!allowedMethods.includes(method)) {
    res.setHeader("Allow", allowedMethods.join(", "));

    sendError(
      res,
      405,
      "METHOD_NOT_ALLOWED",
      "The HTTP method is not supported for this endpoint.",
      { allowedMethods },
    );

    return;
  }

  next();
});

// Require JSON for chat and context POST requests
app.use((req, res, next) => {
  const path = getRequestPath(req.path);

  const requiresJson =
    req.method === "POST" &&
    (path === "/v1/chat" || path === "/v1/context");

  if (requiresJson && !req.is("application/json")) {
    sendError(
      res,
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "This endpoint requires an application/json request body.",
    );

    return;
  }

  next();
});

// JSON parser
app.use(
  express.json({
    limit: "32kb",
    strict: true,
    inflate: false,
  }),
);

// Request body validation
app.use((req, res, next) => {
  if (req.method !== "POST") {
    next();
    return;
  }

  const path = getRequestPath(req.path);

  const allowedFields: Record<string, string[]> = {
    "/v1/chat": ["sessionId", "message"],
    "/v1/context": ["sessionId", "context"],
  };

  const allowedKeys = allowedFields[path];

  if (!allowedKeys) {
    next();
    return;
  }

  const body = req.body;

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    sendError(
      res,
      400,
      "INVALID_REQUEST_BODY",
      "Request body must be a valid JSON object.",
    );

    return;
  }

  const hasUnknownFields = Object.keys(body).some(
    (key) => !allowedKeys.includes(key),
  );

  if (hasUnknownFields) {
    sendError(
      res,
      400,
      "UNKNOWN_REQUEST_FIELD",
      "Request body contains unsupported fields.",
    );

    return;
  }

  next();
});

// Client ID validation and normalization
app.use((req, res, next) => {
  const path = getRequestPath(req.path);

  const isApiRequest =
    path === "/v1/chat" ||
    path === "/v1/session" ||
    path.startsWith("/v1/session/") ||
    path === "/v1/context" ||
    path.startsWith("/v1/context/");

  if (!isApiRequest) {
    next();
    return;
  }

  const clientId = req.header("x-lumi-client-id");

  if (typeof clientId !== "string") {
    sendError(
      res,
      400,
      "INVALID_CLIENT_ID",
      "A valid LUMI client ID is required.",
    );

    return;
  }

  const normalizedClientId = clientId.trim();

  if (
    normalizedClientId.length === 0 ||
    normalizedClientId.length > 128
  ) {
    sendError(
      res,
      400,
      "INVALID_CLIENT_ID",
      "Client ID must contain 1 to 128 characters.",
    );

    return;
  }

  req.headers["x-lumi-client-id"] = normalizedClientId;

  next();
});

// Session UUID validation
app.use((req, res, next) => {
  const path = getRequestPath(req.path);
  const method = req.method.toUpperCase();

  let sessionId: unknown;

  if (method === "POST" && path === "/v1/session") {
    next();
    return;
  }

  if (
    method === "POST" &&
    (path === "/v1/chat" || path === "/v1/context")
  ) {
    sessionId = req.body?.sessionId;
  } else if (
    method === "GET" ||
    method === "HEAD" ||
    method === "DELETE"
  ) {
    const match = path.match(
      /^\/v1\/(?:session|context)\/([^/]+)$/,
    );

    if (!match) {
      next();
      return;
    }

    sessionId = match[1];
  } else {
    next();
    return;
  }

  if (
    typeof sessionId !== "string" ||
    !SESSION_ID_PATTERN.test(sessionId)
  ) {
    sendError(
      res,
      400,
      "INVALID_SESSION_ID",
      "Session ID must be a valid UUID v4.",
    );

    return;
  }

  next();
});

// Health endpoint remains available during shutdown.
app.use("/v1/health", healthRoutes);

// Reject new API work after shutdown starts.
app.use("/v1", shutdownGuard);

// API routes
app.use("/v1/chat", chatRoutes);
app.use("/v1/session", sessionRoutes);
app.use("/v1/context", contextRoutes);

// Root endpoint
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      name: "LUMI",
      description: "Your Intelligent Companion Inside Minecraft.",
      version: "0.1.0",
      status: "running",
    },
  });
});

// Error handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Start HTTP server
const server = app.listen(PORT, "0.0.0.0", () => {
  console.log("--------------------------------");
  console.log("       LUMI BACKEND");
  console.log("--------------------------------");
  console.log("Status: ONLINE");
  console.log(`Port: ${PORT}`);
  console.log("Health: /v1/health");
  console.log("Chat: /v1/chat");
  console.log("Session: /v1/session");
  console.log("Context: /v1/context");
  console.log("--------------------------------");
});

// HTTP server error handling
server.on("error", (error) => {
  console.error("[LUMI] HTTP server error:", error);
  process.exitCode = 1;
});

// Graceful shutdown
registerGracefulShutdown(server);
