
import test from "node:test";
import assert from "node:assert/strict";

import {
  WorldEnvironmentSession
} from "../scripts/world/world-environment-session.js";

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

test("Starts without a snapshot", () => {
  const session = new WorldEnvironmentSession();

  assert.equal(session.hasSnapshot(), false);
  assert.equal(session.getLatest(), null);
});

test("Stores a successful environment snapshot", () => {
  const session = new WorldEnvironmentSession();

  const result = session.capture(
    createWorld(),
    () => createPlayer(),
    1000
  );

  assert.equal(result.success, true);
  assert.equal(session.hasSnapshot(), true);

  const snapshot = session.getLatest();

  assert.notEqual(snapshot, null);
  assert.equal(snapshot?.capturedAt, 1000);
  assert.equal(snapshot?.runtimeVerified, false);
});

test("Keeps the previous snapshot after failed capture", () => {
  const session = new WorldEnvironmentSession();

  session.capture(
    createWorld(),
    () => createPlayer(),
    1000
  );

  const result = session.capture(
    null,
    () => createPlayer(),
    2000
  );

  assert.equal(result.success, false);
  assert.equal(session.getLatest()?.capturedAt, 1000);
});

test("Returns an isolated snapshot copy", () => {
  const session = new WorldEnvironmentSession();

  session.capture(
    createWorld(),
    () => createPlayer(),
    1000
  );

  const first = session.getLatest();

  assert.notEqual(first, null);

  if (first) {
    first.capturedAt = 9999;
  }

  assert.equal(session.getLatest()?.capturedAt, 1000);
});

test("Clears the current snapshot", () => {
  const session = new WorldEnvironmentSession();

  session.capture(
    createWorld(),
    () => createPlayer(),
    1000
  );

  session.clear();

  assert.equal(session.hasSnapshot(), false);
  assert.equal(session.getLatest(), null);
});

test("Does not mark snapshots as runtime verified", () => {
  const session = new WorldEnvironmentSession();

  const result = session.capture(
    createWorld(),
    () => createPlayer(),
    1000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.runtimeVerified, false);
  }
});
