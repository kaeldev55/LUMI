import express from "express";

import healthRoutes from "./api/health.routes.js";
import chatRoutes from "./api/chat.routes.js";
import sessionRoutes from "./api/session.routes.js";
import contextRoutes from "./api/context.routes.js";

import {
  notFoundHandler,
  errorHandler,
} from "./middleware/error-handler.js";

const app = express();

const PORT = Number(process.env.PORT) || 3000;

app.disable("x-powered-by");

app.use(
  express.json({
    limit: "32kb",
  }),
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
