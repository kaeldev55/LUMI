
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import express from "express";
import type { Server } from "node:http";

import chatRoutes from "./chat.routes.js";
import sessionRoutes from "./session.routes.js";

function createClientId(): string {
  return `test_${randomUUID()}`;
}

function startTestServer(): Promise<Server> {
  const app = express();

  app.use(express.json({ limit: "16kb" }));

  app.use("/v1/sessions", sessionRoutes);
  app.use("/v1/chat", chatRoutes);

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
  const response = await fetch(
    `${baseUrl}/v1/sessions`,
    {
      method: "POST",
      headers: {
        "x-lumi-client-id": clientId,
      },
    },
  );

  assert.equal(response.status, 201);

  const body = await response.json() as {
    data: {
      sessionId: string;
    };
  };

  return body.data.sessionId;
}

describe("Chat API integration", () => {
  it("rejects requests without a client ID", async () => {
    const server = await startTestServer();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/v1/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sessionId: randomUUID(),
            message: "Hello LUMI",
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
        "INVALID_CLIENT_ID",
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("rejects empty messages", async () => {
    const server = await startTestServer();
    const clientId = createClientId();

    try {
      const baseUrl = getServerUrl(server);
      const sessionId = await createSession(
        baseUrl,
        clientId,
      );

      const response = await fetch(
        `${baseUrl}/v1/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-lumi-client-id": clientId,
          },
          body: JSON.stringify({
            sessionId,
            message: "   ",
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
        "INVALID_MESSAGE",
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("rejects messages exceeding 2000 characters", async () => {
    const server = await startTestServer();
    const clientId = createClientId();

    try {
      const baseUrl = getServerUrl(server);
      const sessionId = await createSession(
        baseUrl,
        clientId,
      );

      const response = await fetch(
        `${baseUrl}/v1/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-lumi-client-id": clientId,
          },
          body: JSON.stringify({
            sessionId,
            message: "a".repeat(2001),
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
        "MESSAGE_TOO_LONG",
      );
    } finally {
      await closeTestServer(server);
    }
  });

  it("rejects requests for nonexistent sessions", async () => {
    const server = await startTestServer();
    const clientId = createClientId();

    try {
      const response = await fetch(
        `${getServerUrl(server)}/v1/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-lumi-client-id": clientId,
          },
          body: JSON.stringify({
            sessionId: randomUUID(),
            message: "Hello LUMI",
          }),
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

  it("prevents another client from using a session", async () => {
    const server = await startTestServer();

    const ownerClientId = createClientId();
    const otherClientId = createClientId();

    try {
      const baseUrl = getServerUrl(server);
      const sessionId = await createSession(
        baseUrl,
        ownerClientId,
      );

      const response = await fetch(
        `${baseUrl}/v1/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-lumi-client-id": otherClientId,
          },
          body: JSON.stringify({
            sessionId,
            message: "Hello LUMI",
          }),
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
});
        
