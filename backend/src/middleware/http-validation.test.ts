
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import express from "express";
import type { Server } from "node:http";

import {
  requestIdMiddleware,
} from "./request-id.middleware.js";

import {
  errorHandlerMiddleware,
} from "./error-handler.middleware.js";

import {
  sendError,
} from "../api/response.js";

function startTestServer(): Promise<Server> {
  const app = express();

  app.use(requestIdMiddleware);

  app.use((req, res, next) => {
    const allowedMethods = [
      "GET",
      "POST",
      "DELETE",
      "OPTIONS",
    ];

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

  app.use(
    express.json({
      limit: "16kb",
      strict: true,
    }),
  );

  app.use((req, res, next) => {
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

  app.post("/test", (_req, res) => {
    res.status(200).json({
      success: true,
    });
  });

  app.use((_req, res) => {
    sendError(
      res,
      404,
      "NOT_FOUND",
      "Route was not found.",
    );
  });

  app.use(errorHandlerMiddleware);

  const server = app.listen(0);

  return new Promise((resolve, reject) => {
    server.once("listening", () => resolve(server));
    server.once("error", reject);
  });
}

function getServerUrl(server: Server): string {
  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Unable to resolve test server address.");
  }

  return `http://127.0.0.1:${address.port}`;
}

function closeTestServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

describe("HTTP validation integration", () => {
  it("rejects unsupported HTTP methods", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/test`,
        {
          method: "PUT",
        },
      );

      const body = await response.json() as {
        success: boolean;
        error: {
          code: string;
        };
      };

      assert.equal(response.status, 405);
      assert.equal(body.success, false);

      assert.equal(
        body.error.code,
        "METHOD_NOT_ALLOWED",
      );

      assert.ok(
        response.headers.get("x-request-id"),
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("rejects malformed JSON", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/test`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: "{invalid-json}",
        },
      );

      const body = await response.json() as {
        success: boolean;
        error: {
          code: string;
        };
      };

      assert.equal(response.status, 400);
      assert.equal(body.success, false);

      assert.equal(
        body.error.code,
        "INVALID_JSON",
      );

      assert.ok(
        response.headers.get("x-request-id"),
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("rejects unsupported content types", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/test`,
        {
          method: "POST",
          headers: {
            "content-type": "text/plain",
          },
          body: "hello",
        },
      );

      const body = await response.json() as {
        success: boolean;
        error: {
          code: string;
        };
      };

      assert.equal(response.status, 415);
      assert.equal(body.success, false);

      assert.equal(
        body.error.code,
        "UNSUPPORTED_MEDIA_TYPE",
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("returns 404 for unknown routes", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/missing`,
      );

      const body = await response.json() as {
        success: boolean;
        error: {
          code: string;
        };
      };

      assert.equal(response.status, 404);
      assert.equal(body.success, false);

      assert.equal(
        body.error.code,
        "NOT_FOUND",
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("accepts valid JSON requests", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/test`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({
            message: "Hello LUMI",
          }),
        },
      );

      const body = await response.json() as {
        success: boolean;
      };

      assert.equal(response.status, 200);
      assert.equal(body.success, true);
    } finally {
      await closeTestServer(server);
    }
  });
});
        
