
import test from "node:test";
import assert from "node:assert/strict";

import {
  InitializationStateManager
} from "../scripts/core/initialization-state.js";

import {
  LumiCore
} from "../scripts/core/lumi-core.js";

test("Initialization starts from idle state", () => {
  const manager = new InitializationStateManager();

  assert.equal(manager.state, "idle");
  assert.equal(manager.isRunning, false);
  assert.equal(manager.isComplete, false);

  const snapshot = manager.snapshot;

  assert.equal(snapshot.attempts, 0);
  assert.equal(snapshot.retryCount, 0);
  assert.equal(snapshot.startedAt, null);
  assert.equal(snapshot.completedAt, null);
  assert.equal(snapshot.lastError, null);
});

test("Initialization transitions to ready", () => {
  const manager = new InitializationStateManager();

  manager.begin();

  assert.equal(manager.state, "starting");
  assert.equal(manager.isRunning, true);

  manager.complete();

  assert.equal(manager.state, "ready");
  assert.equal(manager.isRunning, false);
  assert.equal(manager.isComplete, true);
  assert.equal(manager.snapshot.attempts, 1);
  assert.ok(manager.snapshot.startedAt);
  assert.ok(manager.snapshot.completedAt);
});

test("Initialization supports partial completion", () => {
  const manager = new InitializationStateManager();

  manager.begin();
  manager.complete(true);

  assert.equal(manager.state, "partial");
  assert.equal(manager.isComplete, true);
});

test("Initialization records failure details", () => {
  const manager = new InitializationStateManager();

  manager.begin();
  manager.fail(new Error("Startup test failure"));

  const snapshot = manager.snapshot;

  assert.equal(snapshot.state, "failed");
  assert.equal(snapshot.lastError, "Startup test failure");
  assert.equal(snapshot.attempts, 1);
  assert.ok(snapshot.completedAt);
});

test("Initialization retry updates attempt counters", () => {
  const manager = new InitializationStateManager();

  manager.begin();
  manager.fail(new Error("First attempt failed"));

  manager.beginRetry();

  assert.equal(manager.state, "retrying");
  assert.equal(manager.snapshot.attempts, 2);
  assert.equal(manager.snapshot.retryCount, 1);
  assert.equal(manager.snapshot.lastError, null);

  manager.complete();

  assert.equal(manager.state, "ready");
  assert.equal(manager.isComplete, true);
});

test("Initialization rejects invalid transitions", () => {
  const manager = new InitializationStateManager();

  assert.throws(
    () => manager.complete(),
    /Cannot complete initialization/
  );

  assert.throws(
    () => manager.beginRetry(),
    /Cannot retry initialization/
  );

  manager.begin();

  assert.throws(
    () => manager.begin(),
    /Cannot begin initialization/
  );
});

test("Initialization cannot reset while running", () => {
  const manager = new InitializationStateManager();

  manager.begin();

  assert.throws(
    () => manager.reset(),
    /Cannot reset initialization/
  );
});

test("Initialization reset restores initial snapshot", () => {
  const manager = new InitializationStateManager();

  manager.begin();
  manager.fail(new Error("Temporary failure"));
  manager.reset();

  assert.deepEqual(manager.snapshot, {
    state: "idle",
    attempts: 0,
    retryCount: 0,
    startedAt: null,
    completedAt: null,
    lastError: null
  });
});

test("LumiCore exposes successful initialization snapshot", () => {
  const core = new LumiCore();

  core.registerModule({
    id: "test-module",
    initialize() {}
  });

  assert.equal(core.start(), "ready");

  const snapshot = core.getInitializationSnapshot();

  assert.equal(snapshot.state, "ready");
  assert.equal(snapshot.attempts, 1);
  assert.equal(snapshot.retryCount, 0);
  assert.equal(snapshot.lastError, null);
});

test("LumiCore exposes partial initialization snapshot", () => {
  const core = new LumiCore();

  core.registerModule({
    id: "failing-module",
    initialize() {
      throw new Error("Expected module failure");
    }
  });

  assert.equal(core.start(), "partial");

  const snapshot = core.getInitializationSnapshot();

  assert.equal(snapshot.state, "partial");
  assert.equal(snapshot.attempts, 1);
  assert.equal(snapshot.completedAt !== null, true);
});

test("LumiCore does not initialize modules twice", () => {
  const core = new LumiCore();
  let calls = 0;

  core.registerModule({
    id: "counter-module",
    initialize() {
      calls++;
    }
  });

  core.start();
  core.start();

  assert.equal(calls, 1);
  assert.equal(core.getInitializationSnapshot().attempts, 1);
});
