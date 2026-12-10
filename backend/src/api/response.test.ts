
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  sendSuccess,
  sendError,
} from "./response.js";

function createMockResponse(requestId?: string) {
  const result: {
    statusCode: number;
    body: unknown;
  } = {
    statusCode: 200,
    body: null,
  };

  const res = {
    locals: {
      requestId,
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

describe("API response helpers", () => {
  it("creates a successful response", () => {
    const { res, result } = createMockResponse();

    sendSuccess(res as never, 200, {
      message: "LUMI online",
    });

    assert.equal(result.statusCode, 200);
    assert.deepEqual(result.body, {
      success: true,
      data: {
        message: "LUMI online",
      },
    });
  });

  it("includes request ID in error responses", () => {
    const { res, result } = createMockResponse(
      "request_123456",
    );

    sendError(
      res as never,
      400,
      "INVALID_JSON",
      "Invalid JSON payload.",
    );

    assert.equal(result.statusCode, 400);
    assert.deepEqual(result.body, {
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Invalid JSON payload.",
        requestId: "request_123456",
      },
    });
  });

  it("includes optional error details", () => {
    const { res, result } = createMockResponse();

    sendError(
      res as never,
      422,
      "VALIDATION_ERROR",
      "Validation failed.",
      { field: "message" },
    );

    assert.deepEqual(result.body, {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Validation failed.",
        details: {
          field: "message",
        },
      },
    });
  });
});
