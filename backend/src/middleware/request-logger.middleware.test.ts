
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  requestLoggerMiddleware,
} from "./request-logger.middleware.js";

describe("Request logger middleware", () => {
  it("calls next() to continue the request", () => {
    let nextCalled = false;

    const req = {
      method: "GET",
      path: "/v1/health",
    };

    const res = {
      locals: {
        requestId: "request_123456",
      },
      on() {
        return this;
      },
    };

    requestLoggerMiddleware(
      req as Request,
      res as unknown as Response,
      (() => {
        nextCalled = true;
      }) as NextFunction,
    );

    assert.equal(nextCalled, true);
  });

  it("logs request information after response finishes", () => {
    let finishCallback: (() => void) | undefined;
    let loggedRecord: Record<string, unknown> | undefined;

    const originalInfo = console.info;

    const req = {
      method: "POST",
      path: "/v1/chat",
    };

    const res = {
      statusCode: 200,
      locals: {
        requestId: "request_123456",
      },
      on(event: string, callback: () => void) {
        if (event === "finish") {
          finishCallback = callback;
        }

        return this;
      },
    };

    try {
      console.info = (...args: unknown[]) => {
        loggedRecord = args[0] as Record<string, unknown>;
      };

      requestLoggerMiddleware(
        req as Request,
        res as unknown as Response,
        (() => {}) as NextFunction,
      );

      assert.ok(finishCallback);

      finishCallback();

      assert.ok(loggedRecord);
      assert.equal(loggedRecord.level, "info");
      assert.equal(loggedRecord.type, "http_request");
      assert.equal(loggedRecord.requestId, "request_123456");
      assert.equal(loggedRecord.method, "POST");
      assert.equal(loggedRecord.path, "/v1/chat");
      assert.equal(loggedRecord.statusCode, 200);
      assert.equal(typeof loggedRecord.durationMs, "number");
      assert.equal(typeof loggedRecord.timestamp, "string");
    } finally {
      console.info = originalInfo;
    }
  });

  it("uses unknown when request ID is unavailable", () => {
    let finishCallback: (() => void) | undefined;
    let loggedRecord: Record<string, unknown> | undefined;

    const originalInfo = console.info;

    const req = {
      method: "GET",
      path: "/unknown",
    };

    const res = {
      statusCode: 404,
      locals: {},
      on(event: string, callback: () => void) {
        if (event === "finish") {
          finishCallback = callback;
        }

        return this;
      },
    };

    try {
      console.info = (...args: unknown[]) => {
        loggedRecord = args[0] as Record<string, unknown>;
      };

      requestLoggerMiddleware(
        req as Request,
        res as unknown as Response,
        (() => {}) as NextFunction,
      );

      finishCallback?.();

      assert.ok(loggedRecord);
      assert.equal(loggedRecord.requestId, "unknown");
      assert.equal(loggedRecord.statusCode, 404);
    } finally {
      console.info = originalInfo;
    }
  });
});
