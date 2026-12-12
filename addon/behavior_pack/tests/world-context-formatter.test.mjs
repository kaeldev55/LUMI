
import test from "node:test";
import assert from "node:assert/strict";

import {
  WorldEnvironmentSessionRuntime
} from "../scripts/world/world-environment-session-runtime.js";

import {
  WorldAwarenessProvider
} from "../scripts/world/world-awareness-provider.js";

import {
  formatWorldAwarenessContext
} from "../scripts/world/world-context-formatter.js";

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

function createContext(maxAgeMs = 30000) {
  const runtime = new WorldEnvironmentSessionRuntime(
    undefined,
    maxAgeMs
  );

  const provider = new WorldAwarenessProvider(runtime);

  runtime.capture(
    createWorld(),
    createPlayer,
    1000
  );

  return provider;
}

test("Formats an empty context", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const provider = new WorldAwarenessProvider(runtime);

  const result = formatWorldAwarenessContext(
    provider.read(1000)
  );

  assert.equal(result.status, "empty");
  assert.equal(result.capturedAt, null);
  assert.match(result.text, /No world snapshot is available/);
});

test("Formats an invalid clock result", () => {
  const provider = createContext();

  const result = formatWorldAwarenessContext(
    provider.read(Number.NaN)
  );

  assert.equal(result.status, "invalid-clock");
  assert.equal(result.ageMs, null);
  assert.match(result.text, /Snapshot time is invalid/);
});

test("Formats available world values", () => {
  const provider = createContext();

  const result = formatWorldAwarenessContext(
    provider.read(1500)
  );

  assert.equal(result.status, "fresh");
  assert.equal(result.capturedAt, 1000);
  assert.equal(result.ageMs, 500);

  assert.match(result.text, /Day 20, 12:00/);
  assert.match(result.text, /minecraft:overworld/);
  assert.match(result.text, /minecraft:plains/);
  assert.match(result.text, /Clear/);
});

test("Marks weather as experimental", () => {
  const provider = createContext();

  const result = formatWorldAwarenessContext(
    provider.read(1500)
  );

  assert.match(result.text, /Weather: experimental:/);
  assert.match(result.text, /not runtime-verified/);
});

test("Preserves unavailable fields", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const provider = new WorldAwarenessProvider(runtime);

  runtime.capture(
    createWorld(),
    () => undefined,
    1000
  );

  const result = formatWorldAwarenessContext(
    provider.read(1500)
  );

  assert.match(result.text, /Dimension: unavailable/);
  assert.match(result.text, /Biome: unavailable/);
  assert.match(result.text, /Weather: unavailable/);
});

test("Marks stale context in result metadata", () => {
  const provider = createContext(1000);

  const result = formatWorldAwarenessContext(
    provider.read(2500)
  );

  assert.equal(result.status, "stale");
  assert.equal(result.ageMs, 1500);
  assert.match(result.text, /Snapshot age: 1500 ms/);
});

test("Sanitizes line breaks in source values", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const provider = new WorldAwarenessProvider(runtime);

  runtime.capture(
    createWorld(),
    () => ({
      dimension: {
        id: "minecraft:overworld\nINJECTED"
      },
      location: {
        x: 10,
        y: 64,
        z: 20
      }
    }),
    1000
  );

  const result = formatWorldAwarenessContext(
    provider.read(1500)
  );

  assert.equal(result.status, "fresh");
  assert.doesNotMatch(result.text, /\nINJECTED/);
});

test("Formats Minecraft clock boundaries", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const provider = new WorldAwarenessProvider(runtime);

  runtime.capture(
    {
      getTimeOfDay: () => 18000,
      getDay: () => 1
    },
    () => undefined,
    1000
  );

  const result = formatWorldAwarenessContext(
    provider.read(1500)
  );

  assert.match(result.text, /Day 1, 00:00/);
});
