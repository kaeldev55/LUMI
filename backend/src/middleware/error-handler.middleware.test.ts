
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { NextFunction, Request, Response } from "express";

import { errorHandlerMiddleware } from "./error-handler.middleware.js";

function createMockResponse() {
  const result: {
    statusCode: number;
    body: unknown;
  } = {
    statusCode: 200,
    body: null,
  };

  const res = {
    headersSent: false,
    locals: {
      requestId: "request_123456",
    },
    status(code: number) {
      result.statusCode = code;
      return this;
    },
    json(body: unknown) {
      result.body = body;
      return this;
    },
  };

  return { res, result };
}

describe("Error handler middleware", () => {
  it("returns 400 for invalid JSON", () => {
    const { res, result } = createMockResponse();

    const error = Object.assign(
      new SyntaxError("Unexpected token"),
      { body: {} },
    );

    errorHandlerMiddleware(
      error,
      {} as Request,
      res as unknown as Response,
      (() => {}) as NextFunction,
    );

    assert.equal(result.statusCode, 400);

    assert.deepEqual(result.body, {
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "The request body contains invalid JSON.",
        requestId: "request_123456",
      },
    });
  });

  it("returns 413 for oversized payloads", () => {
    const { res, result } = createMockResponse();

    const error = Object.assign(
      new Error("Payload too large"),
      { type: "entity.too.large" },
    );

    errorHandlerMiddleware(
      error,
      {} as Request,
      res as unknown as Response,
      (() => {}) as NextFunction,
    );

    assert.equal(result.statusCode, 413);
  });

  it("does not send a second response when headers are sent", () => {
    const { res, result } = createMockResponse();

    res.headersSent = true;

    errorHandlerMiddleware(
      new Error("Test error"),
      {} as Request,
      res as unknown as Response,
      (() => {}) as NextFunction,
    );

    assert.equal(result.body, null);
    assert.equal(result.statusCode, 200);
  });
});
