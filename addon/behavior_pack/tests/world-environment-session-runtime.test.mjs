
import test from "node:test";
import assert from "node:assert/strict";

import {
  WorldEnvironmentSessionRuntime
} from "../scripts/world/world-environment-session-runtime.js";

function createWorld() {
  return {
    getTimeOfDay: () => 6000,
    getDay: () => 20
  };
}

function createPlayer() {
  return {
    dimension: {
      id: "minecraft:overworld",
      getBiome: () => ({
        id: "minecraft:plains"
      }),
      getWeather: () => "Clear"
    },
    location: {
      x: 10,
      y: 64,
      z: 20
    }
  };
}

function createSignal() {
  let callback = null;

  return {
    signal: {
      subscribe(handler) {
        callback = handler;
      }
    },
    emit(event = {}) {
      callback?.(event);
    }
  };
}

test("Rejects an invalid event signal", () => {
  const runtime = new WorldEnvironmentSessionRuntime();

  assert.equal(
    runtime.start(null, createWorld(), createPlayer),
    false
  );
});

test("Starts with a valid spawn signal", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const event = createSignal();

  assert.equal(
    runtime.start(event.signal, createWorld(), createPlayer),
    true
  );

  assert.equal(runtime.isStarted(), true);
});

test("Captures a snapshot after player spawn", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const event = createSignal();

  runtime.start(
    event.signal,
    createWorld(),
    createPlayer
  );

  event.emit();

  assert.notEqual(runtime.getLatest(), null);
  assert.equal(
    runtime.getLatest()?.runtimeVerified,
    false
  );
});

test("Prevents duplicate runtime subscriptions", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const event = createSignal();

  assert.equal(
    runtime.start(event.signal, createWorld(), createPlayer),
    true
  );

  assert.equal(
    runtime.start(event.signal, createWorld(), createPlayer),
    false
  );
});

test("Keeps runtime inactive when player provider is invalid", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const event = createSignal();

  assert.equal(
    runtime.start(event.signal, createWorld(), null),
    false
  );

  assert.equal(runtime.isStarted(), false);
});

test("Exposes the last capture result", () => {
  const runtime = new WorldEnvironmentSessionRuntime();

  const result = runtime.capture(
    createWorld(),
    createPlayer,
    5000
  );

  assert.equal(result.success, true);
  assert.equal(runtime.getLastResult()?.success, true);
});

test("Performs an initial capture when runtime starts", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const event = createSignal();

  const started = runtime.start(
    event.signal,
    createWorld(),
    createPlayer
  );

  assert.equal(started, true);
  assert.notEqual(runtime.getLatest(), null);
});

test("Reads the initial snapshot through the environment query", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const event = createSignal();

  runtime.start(
    event.signal,
    createWorld(),
    createPlayer
  );

  const snapshot = runtime.getLatest();
  assert.notEqual(snapshot, null);

  const result = runtime.readEnvironment(
    snapshot.capturedAt + 100
  );

  assert.equal(result.status, "fresh");

  if (result.status === "fresh") {
    assert.equal(result.ageMs, 100);
    assert.equal(result.snapshot.runtimeVerified, false);
  }
});

test("Reports stale environment snapshots", () => {
  const runtime = new WorldEnvironmentSessionRuntime(
    undefined,
    1000
  );

  const result = runtime.capture(
    createWorld(),
    createPlayer,
    5000
  );

  assert.equal(result.success, true);
  assert.equal(
    runtime.readEnvironment(6500).status,
    "stale"
  );
});

test("Reports empty environment before first capture", () => {
  const runtime = new WorldEnvironmentSessionRuntime();

  assert.equal(
    runtime.readEnvironment(1000).status,
    "empty"
  );
});

test("Uses the same session for capture and query", () => {
  const runtime = new WorldEnvironmentSessionRuntime();

  runtime.capture(
    createWorld(),
    createPlayer,
    1000
  );

  const result = runtime.readEnvironment(1500);

  assert.equal(result.status, "fresh");
});
