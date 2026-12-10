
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

  app.use(
    express.json({
      limit: "16kb",
      strict: true,
    }),
  );

  app.post("/test", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Payload accepted",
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

describe("Payload protection integration", () => {
  it("accepts payloads within the configured size limit", async () => {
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
            message: "LUMI".repeat(100),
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

  it("rejects payloads exceeding the configured size limit", async () => {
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
            message: "A".repeat(20_000),
          }),
        },
      );

      const body = await response.json() as {
        success: boolean;
        error: {
          code: string;
        };
      };

      assert.equal(response.status, 413);
      assert.equal(body.success, false);

      assert.equal(
        body.error.code,
        "PAYLOAD_TOO_LARGE",
      );

      assert.ok(
        response.headers.get("x-request-id"),
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("rejects primitive JSON payloads", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/test`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify("not-an-object"),
        },
      );

      assert.equal(response.status, 400);
    } finally {
      await closeTestServer(server);
    }
  });
});
    
