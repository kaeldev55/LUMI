
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import express from "express";
import type { Server } from "node:http";

import sessionRoutes from "./session.routes.js";

import {
  requestIdMiddleware,
} from "../middleware/request-id.middleware.js";

function startTestServer(): Promise<Server> {
  const app = express();

  app.use(requestIdMiddleware);
  app.use(express.json());

  app.use("/v1/sessions", sessionRoutes);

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

function createClientId(): string {
  return `test_${crypto.randomUUID()}`;
}

describe("Session API integration", () => {
  it("creates a new session", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/v1/sessions`,
        {
          method: "POST",
          headers: {
            "x-lumi-client-id": createClientId(),
          },
        },
      );

      const body = await response.json() as {
        success: boolean;
        data: {
          sessionId: string;
          createdAt: number;
          expiresAt: number;
        };
      };

      assert.equal(response.status, 201);
      assert.equal(body.success, true);

      assert.match(
        body.data.sessionId,
        /^[0-9a-f-]{36}$/i,
      );

      assert.equal(
        typeof body.data.createdAt,
        "number",
      );

      assert.ok(
        body.data.expiresAt > body.data.createdAt,
      );

      assert.ok(
        response.headers.get("x-request-id"),
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("rejects session creation without a client ID", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/v1/sessions`,
        {
          method: "POST",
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
        "INVALID_CLIENT_ID",
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("retrieves a session owned by the client", async () => {
    const server = await startTestServer();
    const clientId = createClientId();

    try {
      const createResponse = await fetch(
        `${getServerUrl(server)}/v1/sessions`,
        {
          method: "POST",
          headers: {
            "x-lumi-client-id": clientId,
          },
        },
      );

      const created = await createResponse.json() as {
        data: {
          sessionId: string;
        };
      };

      const sessionId = created.data.sessionId;

      const response = await fetch(
        `${getServerUrl(server)}/v1/sessions/${sessionId}`,
        {
          headers: {
            "x-lumi-client-id": clientId,
          },
        },
      );

      const body = await response.json() as {
        success: boolean;
        data: {
          sessionId: string;
          messageCount: number;
        };
      };

      assert.equal(response.status, 200);
      assert.equal(body.success, true);
      assert.equal(body.data.sessionId, sessionId);
      assert.equal(body.data.messageCount, 0);
    } finally {
      await closeTestServer(server);
    }
  });

  it("prevents another client from accessing a session", async () => {
    const server = await startTestServer();

    const ownerClientId = createClientId();
    const otherClientId = createClientId();

    try {
      const createResponse = await fetch(
        `${getServerUrl(server)}/v1/sessions`,
        {
          method: "POST",
          headers: {
            "x-lumi-client-id": ownerClientId,
          },
        },
      );

      const created = await createResponse.json() as {
        data: {
          sessionId: string;
        };
      };

      const response = await fetch(
        `${getServerUrl(server)}/v1/sessions/${created.data.sessionId}`,
        {
          headers: {
            "x-lumi-client-id": otherClientId,
          },
        },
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
        "SESSION_NOT_FOUND",
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("deletes a session owned by the client", async () => {
    const server = await startTestServer();
    const clientId = createClientId();

    try {
      const createResponse = await fetch(
        `${getServerUrl(server)}/v1/sessions`,
        {
          method: "POST",
          headers: {
            "x-lumi-client-id": clientId,
          },
        },
      );

      const created = await createResponse.json() as {
        data: {
          sessionId: string;
        };
      };

      const sessionId = created.data.sessionId;

      const deleteResponse = await fetch(
        `${getServerUrl(server)}/v1/sessions/${sessionId}`,
        {
          method: "DELETE",
          headers: {
            "x-lumi-client-id": clientId,
          },
        },
      );

      const deleted = await deleteResponse.json() as {
        success: boolean;
        data: {
          deleted: boolean;
        };
      };

      assert.equal(deleteResponse.status, 200);
      assert.equal(deleted.success, true);
      assert.equal(deleted.data.deleted, true);

      const getResponse = await fetch(
        `${getServerUrl(server)}/v1/sessions/${sessionId}`,
        {
          headers: {
            "x-lumi-client-id": clientId,
          },
        },
      );

      assert.equal(getResponse.status, 404);
    } finally {
      await closeTestServer(server);
    }
  });
});
