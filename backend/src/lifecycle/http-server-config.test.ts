
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";

import { configureHttpServer } from "./http-server-config.js";

describe("HTTP server configuration", () => {
  it("applies the expected timeout limits", () => {
    const server = {
      requestTimeout: 0,
      headersTimeout: 0,
      keepAliveTimeout: 0,
      maxRequestsPerSocket: 0,
    } as unknown as Server;

    configureHttpServer(server);

    assert.equal(server.requestTimeout, 30_000);
    assert.equal(server.headersTimeout, 15_000);
    assert.equal(server.keepAliveTimeout, 5_000);
    assert.equal(server.maxRequestsPerSocket, 100);
  });

  it("keeps header timeout below request timeout", () => {
    const server = {
      requestTimeout: 0,
      headersTimeout: 0,
      keepAliveTimeout: 0,
      maxRequestsPerSocket: 0,
    } as unknown as Server;

    configureHttpServer(server);

    assert.ok(
      server.headersTimeout <= server.requestTimeout,
    );
  });
});
