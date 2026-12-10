
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { classifyError } from "./error-classifier.service.js";

describe("Error classifier", () => {
  it("classifies validation errors", () => {
    const result = classifyError("INVALID_JSON");

    assert.equal(result.category, "VALIDATION");
    assert.equal(result.retryable, false);
    assert.equal(result.severity, "LOW");
  });

  it("classifies authentication errors", () => {
    const result = classifyError("UNAUTHORIZED");

    assert.equal(result.category, "AUTHENTICATION");
    assert.equal(result.retryable, false);
  });

  it("classifies authorization errors", () => {
    const result = classifyError("FORBIDDEN");

    assert.equal(result.category, "AUTHORIZATION");
  });

  it("classifies rate limit errors", () => {
    const result = classifyError("RATE_LIMIT_EXCEEDED");

    assert.equal(result.category, "RATE_LIMIT");
    assert.equal(result.retryable, true);
  });

  it("classifies provider errors", () => {
    const result = classifyError("AI_PROVIDER_ERROR");

    assert.equal(result.category, "PROVIDER");
    assert.equal(result.severity, "HIGH");
  });

  it("classifies network errors", () => {
    const result = classifyError("NETWORK_ERROR");

    assert.equal(result.category, "NETWORK");
    assert.equal(result.retryable, true);
  });

  it("uses internal classification for unknown errors", () => {
    const result = classifyError("UNKNOWN_ERROR");

    assert.equal(result.category, "INTERNAL");
    assert.equal(result.retryable, false);
    assert.equal(result.severity, "HIGH");
  });
});
