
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
    emit() {
      callback?.({});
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
