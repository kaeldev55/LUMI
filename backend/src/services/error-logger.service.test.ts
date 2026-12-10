
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { logError } from "./error-logger.service.js";

describe("Error logger", () => {
  it("does not throw when logging a normal error", () => {
    assert.doesNotThrow(() => {
      logError({
        requestId: "request_123456",
        code: "INVALID_JSON",
        statusCode: 400,
        message: "Invalid JSON payload.",
      });
    });
  });

  it("does not throw when logging an Error object", () => {
    assert.doesNotThrow(() => {
      logError({
        requestId: "request_123456",
        code: "INTERNAL_SERVER_ERROR",
        statusCode: 500,
        message: "Unexpected server error.",
        error: new Error("Test error"),
      });
    });
  });

  it("handles unknown error values", () => {
    assert.doesNotThrow(() => {
      logError({
        code: "INTERNAL_SERVER_ERROR",
        statusCode: 500,
        message: "Unexpected server error.",
        error: "Unknown test failure",
      });
    });
  });

  it("handles missing request identifiers", () => {
    assert.doesNotThrow(() => {
      logError({
        code: "NETWORK_ERROR",
        statusCode: 503,
        message: "Network unavailable.",
      });
    });
  });
});
