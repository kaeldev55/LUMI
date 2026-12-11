
import test from "node:test";
import assert from "node:assert/strict";

import {
  BootstrapStateManager
} from "../scripts/core/bootstrap-state.js";

test("Bootstrap starts in idle state", () => {
  const manager = new BootstrapStateManager();

  assert.equal(manager.state, "idle");
  assert.equal(manager.isRunning, false);

  assert.deepEqual(manager.snapshot, {
    state: "idle",
    startedAt: null,
    completedAt: null,
    lastError: null
  });
});

test("Bootstrap can begin exactly once", () => {
  const manager = new BootstrapStateManager();

  assert.equal(manager.begin(), true);
  assert.equal(manager.state, "starting");
  assert.equal(manager.isRunning, true);

  assert.equal(manager.begin(), false);
  assert.equal(manager.state, "starting");
});

test("Bootstrap can complete successfully", () => {
  const manager = new BootstrapStateManager();

  manager.begin();
  manager.complete("ready");

  assert.equal(manager.state, "ready");
  assert.equal(manager.isRunning, false);
  assert.ok(manager.snapshot.startedAt);
  assert.ok(manager.snapshot.completedAt);
});

test("Bootstrap supports partial completion", () => {
  const manager = new BootstrapStateManager();

  manager.begin();
  manager.complete("partial");

  assert.equal(manager.state, "partial");
  assert.ok(manager.snapshot.completedAt);
});

test("Bootstrap records startup failure", () => {
  const manager = new BootstrapStateManager();

  manager.begin();
  manager.fail(new Error("Bootstrap test failure"));

  assert.equal(manager.state, "failed");
  assert.equal(
    manager.snapshot.lastError,
    "Bootstrap test failure"
  );
  assert.ok(manager.snapshot.completedAt);
});

test("Bootstrap rejects duplicate startup after completion", () => {
  const manager = new BootstrapStateManager();

  manager.begin();
  manager.complete("ready");

  assert.equal(manager.begin(), false);
  assert.equal(manager.state, "ready");
});

test("Bootstrap rejects duplicate startup after failure", () => {
  const manager = new BootstrapStateManager();

  manager.begin();
  manager.fail(new Error("Expected failure"));

  assert.equal(manager.begin(), false);
  assert.equal(manager.state, "failed");
});

test("Bootstrap rejects completion outside starting state", () => {
  const manager = new BootstrapStateManager();

  assert.throws(
    () => manager.complete("ready"),
    /Cannot complete bootstrap/
  );
});

test("Bootstrap rejects failure outside starting state", () => {
  const manager = new BootstrapStateManager();

  assert.throws(
    () => manager.fail(new Error("Unexpected")),
    /Cannot fail bootstrap/
  );
});

test("Bootstrap stores non-Error failure values", () => {
  const manager = new BootstrapStateManager();

  manager.begin();
  manager.fail("Unexpected bootstrap failure");

  assert.equal(
    manager.snapshot.lastError,
    "Unexpected bootstrap failure"
  );
});
