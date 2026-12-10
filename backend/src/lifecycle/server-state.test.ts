import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  isShuttingDown,
  markShuttingDown,
} from "./server-state.js";

describe("Server lifecycle state", () => {
  it("starts in a non-shutdown state", () => {
    assert.equal(isShuttingDown(), false);
  });

  it("marks the server as shutting down", () => {
    markShuttingDown();

    assert.equal(isShuttingDown(), true);
  });

  it("keeps shutdown state after repeated calls", () => {
    markShuttingDown();
    markShuttingDown();

    assert.equal(isShuttingDown(), true);
  });
});
