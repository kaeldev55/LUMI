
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
    getDay: () => 42
  };
}

function createPlayer() {
  return {
    dimension: {
      id: "minecraft:overworld",
      getBiome: () => ({
        id: "minecraft:forest"
      }),
      getWeather: () => "Clear"
    },
    location: {
      x: 120,
      y: 70,
      z: -45
    }
  };
}

function createSpawnSignal() {
  let listener = null;

  return {
    signal: {
      subscribe(callback) {
        listener = callback;
      }
    },

    emit(event) {
      listener?.(event);
    }
  };
}

test("Integrates player spawn, world capture, awareness and formatting", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const provider = new WorldAwarenessProvider(runtime);
  const spawn = createSpawnSignal();

  const started = runtime.start(
    spawn.signal,
    createWorld(),
    event => event?.player
  );

  assert.equal(started, true);

  const initialSnapshot = runtime.getLatest();
  assert.notEqual(initialSnapshot, null);

  const initialResult = provider.read(
    initialSnapshot.capturedAt
  );

  assert.equal(initialResult.status, "fresh");

  if (initialResult.status === "fresh") {
    assert.equal(
      initialResult.context.dimension.status,
      "unavailable"
    );
  }

  spawn.emit({
    player: createPlayer()
  });

  const updatedSnapshot = runtime.getLatest();

  assert.notEqual(updatedSnapshot, null);

  const awareness = provider.read(
    updatedSnapshot.capturedAt
  );

  assert.equal(awareness.status, "fresh");

  const formatted = formatWorldAwarenessContext(
    awareness
  );

  assert.equal(formatted.status, "fresh");
  assert.match(formatted.text, /Day 42, 12:00/);
  assert.match(formatted.text, /minecraft:overworld/);
  assert.match(formatted.text, /minecraft:forest/);
  assert.match(formatted.text, /Weather: experimental:/);
  assert.match(formatted.text, /Runtime verification: not verified/);
});

test("Does not invent player data before spawn", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const provider = new WorldAwarenessProvider(runtime);
  const spawn = createSpawnSignal();

  runtime.start(
    spawn.signal,
    createWorld(),
    event => event?.player
  );

  const snapshot = runtime.getLatest();
  assert.notEqual(snapshot, null);

  const result = formatWorldAwarenessContext(
    provider.read(snapshot.capturedAt)
  );

  assert.match(result.text, /Dimension: unavailable/);
  assert.match(result.text, /Biome: unavailable/);
  assert.match(result.text, /Weather: unavailable/);
});

test("Refreshes context after a later player spawn", () => {
  const runtime = new WorldEnvironmentSessionRuntime();
  const provider = new WorldAwarenessProvider(runtime);
  const spawn = createSpawnSignal();

  runtime.start(
    spawn.signal,
    createWorld(),
    event => event?.player
  );

  const before = runtime.getLatest();
  assert.notEqual(before, null);

  spawn.emit({
    player: createPlayer()
  });

  const after = runtime.getLatest();
  assert.notEqual(after, null);

  const result = provider.read(after.capturedAt);

  assert.equal(result.status, "fresh");

  if (result.status === "fresh") {
    assert.equal(
      result.context.dimension.value.dimensionId,
      "minecraft:overworld"
    );

    assert.equal(
      result.context.biome.value.biomeId,
      "minecraft:forest"
    );
  }
});
