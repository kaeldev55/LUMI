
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

const app = express();

const PORT = Number(process.env.PORT) || 3000;

app.disable("x-powered-by");

app.use(
  express.json({
    limit: "32kb",
  }),
);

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

// API Routes
app.use("/v1/health", healthRoutes);
app.use("/v1/chat", chatRoutes);
app.use("/v1/session", sessionRoutes);
app.use("/v1/context", contextRoutes);

// Root Endpoint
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

// 404 and Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server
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
