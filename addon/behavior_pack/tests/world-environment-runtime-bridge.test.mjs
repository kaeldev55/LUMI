import test from "node:test";
import assert from "node:assert/strict";

import {
  readWorldEnvironmentRuntime
} from "../scripts/world/world-environment-runtime-bridge.js";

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

test("Reads environment from runtime-shaped sources", () => {
  const result = readWorldEnvironmentRuntime(
    createWorld(),
    () => createPlayer(),
    1000
  );

  assert.equal(result.success, true);

  if (result.success) {
    const snapshot = result.snapshot;

    assert.equal(snapshot.capturedAt, 1000);
    assert.equal(snapshot.runtimeVerified, false);

    assert.equal(snapshot.clock.status, "available");
    assert.equal(snapshot.dimension.status, "available");
    assert.equal(snapshot.biome.status, "available");
    assert.equal(snapshot.weather.status, "experimental");

    if (snapshot.dimension.status === "available") {
      assert.equal(
        snapshot.dimension.value.dimensionId,
        "minecraft:overworld"
      );
    }
  }
});

test("Keeps clock available without a player", () => {
  const result = readWorldEnvironmentRuntime(
    createWorld(),
    () => undefined,
    2000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.clock.status, "available");
    assert.equal(result.snapshot.dimension.status, "unavailable");
    assert.equal(result.snapshot.biome.status, "unavailable");
    assert.equal(result.snapshot.weather.status, "unavailable");
  }
});

test("Handles player provider exceptions", () => {
  const result = readWorldEnvironmentRuntime(
    createWorld(),
    () => {
      throw new Error("Player unavailable");
    },
    3000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.clock.status, "available");
    assert.equal(result.snapshot.dimension.status, "unavailable");
  }
});

test("Handles missing player provider", () => {
  const result = readWorldEnvironmentRuntime(
    createWorld(),
    null,
    4000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.clock.status, "available");
    assert.equal(result.snapshot.biome.status, "unavailable");
  }
});

test("Handles unavailable clock source", () => {
  const result = readWorldEnvironmentRuntime(
    null,
    () => createPlayer(),
    5000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.clock.status, "unavailable");
    assert.equal(result.snapshot.dimension.status, "available");
  }
});

test("Handles unavailable biome API", () => {
  const player = createPlayer();

  delete player.dimension.getBiome;

  const result = readWorldEnvironmentRuntime(
    createWorld(),
    () => player,
    6000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.dimension.status, "available");
    assert.equal(result.snapshot.biome.status, "unavailable");
  }
});

test("Handles unavailable weather API", () => {
  const player = createPlayer();

  delete player.dimension.getWeather;

  const result = readWorldEnvironmentRuntime(
    createWorld(),
    () => player,
    7000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.weather.status, "unavailable");
  }
});

test("Handles biome API exceptions", () => {
  const player = createPlayer();

  player.dimension.getBiome = () => {
    throw new Error("Biome query failed");
  };

  const result = readWorldEnvironmentRuntime(
    createWorld(),
    () => player,
    8000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.dimension.status, "available");
    assert.equal(result.snapshot.biome.status, "unavailable");
  }
});

test("Never marks runtime as verified automatically", () => {
  const result = readWorldEnvironmentRuntime(
    createWorld(),
    () => createPlayer(),
    9000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.runtimeVerified, false);
  }
});

test("Rejects invalid capture timestamp", () => {
  const result = readWorldEnvironmentRuntime(
    createWorld(),
    () => createPlayer(),
    -1
  );

  assert.deepEqual(result, {
    success: false,
    error: "invalid-capture-time"
  });
});
