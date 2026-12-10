
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import express from "express";
import type { Server } from "node:http";

import contextRoutes from "./context.routes.js";
import sessionRoutes from "./session.routes.js";

function createClientId(): string {
  return `test_${randomUUID()}`;
}

function startTestServer(): Promise<Server> {
  const app = express();

  app.use(express.json());

  app.use("/v1/sessions", sessionRoutes);
  app.use("/v1/context", contextRoutes);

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

async function createSession(
  baseUrl: string,
  clientId: string,
): Promise<string> {
  const response = await fetch(`${baseUrl}/v1/sessions`, {
    method: "POST",
    headers: {
      "x-lumi-client-id": clientId,
    },
  });

  assert.equal(response.status, 201);

  const body = await response.json() as {
    data: {
      sessionId: string;
    };
  };

  return body.data.sessionId;
}

describe("Context API integration", () => {
  it("stores and retrieves valid world context", async () => {
    const server = await startTestServer();
    const clientId = createClientId();

    try {
      const baseUrl = getServerUrl(server);
      const sessionId = await createSession(baseUrl, clientId);

      const context = {
        player: {
          position: {
            x: 120,
            y: 64,
            z: -35,
          },
          dimension: "minecraft:overworld",
          health: 20,
          hunger: 18,
        },
        environment: {
          biome: "minecraft:plains",
          weather: "clear",
          time: 6000,
        },
        nearbyEntities: [
          {
            typeId: "minecraft:cow",
            name: "Cow",
            distance: 5,
          },
        ],
        activeNavigation: null,
      };

      const storeResponse = await fetch(
        `${baseUrl}/v1/context`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-lumi-client-id": clientId,
          },
          body: JSON.stringify({
            sessionId,
            context,
          }),
        },
      );

      const stored = await storeResponse.json() as {
        success: boolean;
        data: {
          receivedAt: number;
          expiresAt: number;
        };
      };

      assert.equal(storeResponse.status, 200);
      assert.equal(stored.success, true);
      assert.ok(stored.data.expiresAt > stored.data.receivedAt);

      const getResponse = await fetch(
        `${baseUrl}/v1/context/${sessionId}`,
        {
          headers: {
            "x-lumi-client-id": clientId,
          },
        },
      );

      const retrieved = await getResponse.json() as {
        success: boolean;
        data: {
          context: typeof context;
        };
      };

      assert.equal(getResponse.status, 200);
      assert.equal(retrieved.success, true);

      assert.deepEqual(
        retrieved.data.context,
        context,
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("rejects world context containing unsupported fields", async () => {
    const server = await startTestServer();
    const clientId = createClientId();

    try {
      const baseUrl = getServerUrl(server);
      const sessionId = await createSession(baseUrl, clientId);

      const response = await fetch(
        `${baseUrl}/v1/context`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-lumi-client-id": clientId,
          },
          body: JSON.stringify({
            sessionId,
            context: {
              player: {
                position: {
                  x: 10,
                  y: 64,
                  z: 10,
                },
                secretData: "not allowed",
              },
            },
          }),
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
        "INVALID_WORLD_CONTEXT",
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("prevents another client from reading world context", async () => {
    const server = await startTestServer();

    const ownerClientId = createClientId();
    const otherClientId = createClientId();

    try {
      const baseUrl = getServerUrl(server);
      const sessionId = await createSession(
        baseUrl,
        ownerClientId,
      );

      const storeResponse = await fetch(
        `${baseUrl}/v1/context`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-lumi-client-id": ownerClientId,
          },
          body: JSON.stringify({
            sessionId,
            context: {
              player: {
                health: 20,
              },
            },
          }),
        },
      );

      assert.equal(storeResponse.status, 200);

      const response = await fetch(
        `${baseUrl}/v1/context/${sessionId}`,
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

  it("returns not found when context has not been stored", async () => {
    const server = await startTestServer();
    const clientId = createClientId();

    try {
      const baseUrl = getServerUrl(server);
      const sessionId = await createSession(baseUrl, clientId);

      const response = await fetch(
        `${baseUrl}/v1/context/${sessionId}`,
        {
          headers: {
            "x-lumi-client-id": clientId,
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
        "CONTEXT_NOT_FOUND",
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("deletes stored world context", async () => {
    const server = await startTestServer();
    const clientId = createClientId();

    try {
      const baseUrl = getServerUrl(server);
      const sessionId = await createSession(baseUrl, clientId);

      const storeResponse = await fetch(
        `${baseUrl}/v1/context`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-lumi-client-id": clientId,
          },
          body: JSON.stringify({
            sessionId,
            context: {
              player: {
                health: 20,
              },
            },
          }),
        },
      );

      assert.equal(storeResponse.status, 200);

      const deleteResponse = await fetch(
        `${baseUrl}/v1/context/${sessionId}`,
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
        `${baseUrl}/v1/context/${sessionId}`,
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
        
