
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import express from "express";
import type { Server } from "node:http";

import {
  requestIdMiddleware,
} from "./request-id.middleware.js";

import {
  requestLoggerMiddleware,
} from "./request-logger.middleware.js";

process.env.LUMI_CORS_ORIGINS =
  "https://lumi.example.com";

const { corsMiddleware } = await import(
  "./cors.middleware.js"
);

function startTestServer(): Promise<Server> {
  const app = express();

  app.use(requestIdMiddleware);
  app.use(requestLoggerMiddleware);
  app.use(corsMiddleware);

  app.get("/test", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Pipeline working",
    });
  });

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

describe("Request pipeline integration", () => {
  it("processes a request and returns a request ID", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/test`,
      );

      const body = await response.json() as {
        success: boolean;
        message: string;
      };

      const requestId = response.headers.get(
        "x-request-id",
      );

      assert.equal(response.status, 200);
      assert.equal(body.success, true);
      assert.equal(body.message, "Pipeline working");

      assert.ok(requestId);
      assert.match(
        requestId,
        /^[0-9a-f-]{36}$/i,
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("preserves a valid incoming request ID", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/test`,
        {
          headers: {
            "x-request-id": "pipeline_123456",
          },
        },
      );

      assert.equal(response.status, 200);

      assert.equal(
        response.headers.get("x-request-id"),
        "pipeline_123456",
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("adds CORS headers for an allowed origin", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/test`,
        {
          headers: {
            origin: "https://lumi.example.com",
          },
        },
      );

      assert.equal(response.status, 200);

      assert.equal(
        response.headers.get(
          "access-control-allow-origin",
        ),
        "https://lumi.example.com",
      );

      assert.ok(
        response.headers.get("x-request-id"),
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("rejects a request from an unapproved origin", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/test`,
        {
          headers: {
            origin: "https://untrusted.example.com",
          },
        },
      );

      const body = await response.json() as {
        success: boolean;
        error: {
          code: string;
        };
      };

      assert.equal(response.status, 403);
      assert.equal(body.success, false);

      assert.equal(
        body.error.code,
        "CORS_ORIGIN_DENIED",
      );

      assert.ok(
        response.headers.get("x-request-id"),
      );
    } finally {
      await closeTestServer(server);
    }
  });
});
        
