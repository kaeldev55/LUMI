
import test from "node:test";
import assert from "node:assert/strict";

import {
  WorldEnvironmentSessionRuntime
} from "../scripts/world/world-environment-session-runtime.js";

import {
  WorldAwarenessProvider
} from "../scripts/world/world-awareness-provider.js";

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

function createProvider(maxAgeMs = 30000) {
  const runtime = new WorldEnvironmentSessionRuntime(
    undefined,
    maxAgeMs
  );

  const provider = new WorldAwarenessProvider(runtime);

  return {
    runtime,
    provider
  };
}

test("Rejects an invalid query source", () => {
  assert.throws(
    () => new WorldAwarenessProvider(null)
  );

  assert.throws(
    () => new WorldAwarenessProvider({})
  );
});

test("Returns empty context before first capture", () => {
  const { provider } = createProvider();

  const result = provider.read(1000);

  assert.equal(result.status, "empty");
  assert.equal(result.context, null);
});

test("Returns normalized fresh world context", () => {
  const { runtime, provider } = createProvider();

  runtime.capture(
    createWorld(),
    createPlayer,
    1000
  );

  const result = provider.read(1500);

  assert.equal(result.status, "fresh");

  if (result.status === "fresh") {
    assert.equal(result.context.capturedAt, 1000);
    assert.equal(result.context.ageMs, 500);
    assert.equal(result.context.runtimeVerified, false);

    assert.equal(
      result.context.dimension.status,
      "available"
    );

    assert.equal(
      result.context.dimension.value.dimensionId,
      "minecraft:overworld"
    );

    assert.equal(
      result.context.biome.value.biomeId,
      "minecraft:plains"
    );
  }
});

test("Preserves unavailable fields without inventing values", () => {
  const { runtime, provider } = createProvider();

  runtime.capture(
    createWorld(),
    () => undefined,
    1000
  );

  const result = provider.read(1500);

  assert.equal(result.status, "fresh");

  if (result.status === "fresh") {
    assert.equal(
      result.context.dimension.status,
      "unavailable"
    );

    assert.equal(
      result.context.biome.status,
      "unavailable"
    );

    assert.equal(
      result.context.weather.status,
      "unavailable"
    );
  }
});

test("Preserves experimental weather status", () => {
  const { runtime, provider } = createProvider();

  runtime.capture(
    createWorld(),
    createPlayer,
    1000
  );

  const result = provider.read(1500);

  assert.equal(result.status, "fresh");

  if (result.status === "fresh") {
    assert.equal(
      result.context.weather.status,
      "experimental"
    );
  }
});

test("Returns stale context with its original capture time", () => {
  const { runtime, provider } = createProvider(1000);

  runtime.capture(
    createWorld(),
    createPlayer,
    1000
  );

  const result = provider.read(2500);

  assert.equal(result.status, "stale");

  if (result.status === "stale") {
    assert.equal(result.context.capturedAt, 1000);
    assert.equal(result.context.ageMs, 1500);
  }
});

test("Returns invalid clock without context", () => {
  const { runtime, provider } = createProvider();

  runtime.capture(
    createWorld(),
    createPlayer,
    1000
  );

  const result = provider.read(Number.NaN);

  assert.equal(result.status, "invalid-clock");
  assert.equal(result.context, null);
});

test("Does not expose mutable session state", () => {
  const { runtime, provider } = createProvider();

  runtime.capture(
    createWorld(),
    createPlayer,
    1000
  );

  const result = provider.read(1500);

  assert.equal(result.status, "fresh");

  if (result.status === "fresh") {
    result.context.dimension.value.dimensionId =
      "minecraft:the_end";
  }

  const nextResult = provider.read(1500);

  assert.equal(nextResult.status, "fresh");

  if (nextResult.status === "fresh") {
    assert.equal(
      nextResult.context.dimension.value.dimensionId,
      "minecraft:overworld"
    );
  }
});
    
