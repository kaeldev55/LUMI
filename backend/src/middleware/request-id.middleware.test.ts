
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Request, Response, NextFunction } from "express";

import { requestIdMiddleware } from "./request-id.middleware.js";

function createMockRequest(requestId?: string) {
  return {
    header(name: string) {
      return name === "x-request-id"
        ? requestId
        : undefined;
    },
  };
}

function createMockResponse() {
  const headers: Record<string, string> = {};

  const res = {
    locals: {} as Record<string, unknown>,
    setHeader(name: string, value: string) {
      headers[name] = value;
      return this;
    },
  };

  return { res, headers };
}

describe("Request ID middleware", () => {
  it("generates an ID when none is provided", () => {
    const req = createMockRequest();
    const { res, headers } = createMockResponse();

    let nextCalled = false;

    requestIdMiddleware(
      req as unknown as Request,
      res as unknown as Response,
      (() => {
        nextCalled = true;
      }) as NextFunction,
    );

    const requestId = res.locals.requestId;

    assert.equal(typeof requestId, "string");
    assert.match(
      requestId as string,
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    assert.equal(headers["X-Request-ID"], requestId);
    assert.equal(nextCalled, true);
  });

  it("preserves a valid incoming request ID", () => {
    const incomingId = "request_123456";
    const req = createMockRequest(incomingId);
    const { res, headers } = createMockResponse();

    requestIdMiddleware(
      req as unknown as Request,
      res as unknown as Response,
      (() => {}) as NextFunction,
    );

    assert.equal(res.locals.requestId, incomingId);
    assert.equal(headers["X-Request-ID"], incomingId);
  });

  it("replaces an invalid incoming request ID", () => {
    const req = createMockRequest("invalid request id!");
    const { res, headers } = createMockResponse();

    requestIdMiddleware(
      req as unknown as Request,
      res as unknown as Response,
      (() => {}) as NextFunction,
    );

    const requestId = res.locals.requestId;

    assert.notEqual(requestId, "invalid request id!");
    assert.match(
      requestId as string,
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    assert.equal(headers["X-Request-ID"], requestId);
  });
});
