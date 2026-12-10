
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
    let loggedMessage = "";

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
        loggedMessage = String(args[0]);
      };

      requestLoggerMiddleware(
        req as Request,
        res as unknown as Response,
        (() => {}) as NextFunction,
      );

      assert.ok(finishCallback);

      finishCallback();

      const record = JSON.parse(loggedMessage);

      assert.equal(record.level, "info");
      assert.equal(record.type, "http_request");
      assert.equal(record.requestId, "request_123456");
      assert.equal(record.method, "POST");
      assert.equal(record.path, "/v1/chat");
      assert.equal(record.statusCode, 200);
      assert.equal(typeof record.durationMs, "number");
      assert.equal(typeof record.timestamp, "string");
    } finally {
      console.info = originalInfo;
    }
  });

  it("uses unknown when request ID is unavailable", () => {
    let finishCallback: (() => void) | undefined;
    let loggedMessage = "";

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
        loggedMessage = String(args[0]);
      };

      requestLoggerMiddleware(
        req as Request,
        res as unknown as Response,
        (() => {}) as NextFunction,
      );

      finishCallback?.();

      const record = JSON.parse(loggedMessage);

      assert.equal(record.requestId, "unknown");
      assert.equal(record.statusCode, 404);
    } finally {
      console.info = originalInfo;
    }
  });
});
