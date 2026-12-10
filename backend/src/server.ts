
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

const app = express();

const PORT = Number(process.env.PORT) || 3000;

const SESSION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

app.disable("x-powered-by");

// Baseline security and cache headers.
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

// CORS must run before method and request validation.
app.use(corsMiddleware);

app.use(
  express.json({
    limit: "32kb",
  }),
);

// Validate supported HTTP methods.
app.use((req, res, next) => {
  const path = req.path.replace(/\/+$/, "") || "/";
  const method = req.method.toUpperCase();

  let allowedMethods: string[] | null = null;

  if (path === "/") {
    allowedMethods = ["GET", "HEAD"];
  } else if (path === "/v1/health") {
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

// Validate JSON request bodies.
app.use((req, res, next) => {
  if (req.method !== "POST") {
    next();
    return;
  }

  const path = req.path.replace(/\/+$/, "");

  const allowedFields: Record<string, string[]> = {
    "/v1/chat": ["sessionId", "message"],
    "/v1/context": ["sessionId", "context"],
  };

  const allowedKeys = allowedFields[path];

  if (!allowedKeys) {
    next();
    return;
  }

  if (!req.is("application/json")) {
    sendError(
      res,
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "This endpoint requires an application/json request body.",
    );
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

// Normalize and validate client identifiers.
app.use(
  ["/v1/chat", "/v1/session", "/v1/context"],
  (req, res, next) => {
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
  },
);

// Validate session IDs consistently.
app.use(
  ["/v1/chat", "/v1/session", "/v1/context"],
  (req, res, next) => {
    let sessionId: unknown;

    if (
      req.method === "POST" &&
      (req.path === "/" || req.path === "")
    ) {
      // Creating a session does not require an existing session ID.
      next();
      return;
    }

    if (req.method === "POST") {
      sessionId = req.body?.sessionId;
    } else if (
      req.method === "GET" ||
      req.method === "DELETE"
    ) {
      const segments = req.path.split("/").filter(Boolean);
      sessionId = segments[segments.length - 1];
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
  },
);

// API Routes.
app.use("/v1/health", healthRoutes);
app.use("/v1/chat", chatRoutes);
app.use("/v1/session", sessionRoutes);
app.use("/v1/context", contextRoutes);

// Root Endpoint.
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

// 404 and Error Handling.
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server.
app.listen(PORT, "0.0.0.0", () => {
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
