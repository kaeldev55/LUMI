import test from "node:test";
import assert from "node:assert/strict";

import {
  WorldRuntimeAdapter
} from "../scripts/world/world-runtime-adapter.js";

test("Default adapter does not claim runtime availability", () => {
  const adapter = new WorldRuntimeAdapter();

  assert.equal(adapter.hasSource(), false);
  assert.equal(adapter.isRuntimeVerified(), false);
  assert.equal(adapter.isAvailable(), false);
});

test("Injected source remains unverified", () => {
  const adapter = new WorldRuntimeAdapter(
    () => ({
      dimensionId: "minecraft:overworld",
      timeOfDay: 6000,
      day: 10,
      biomeId: null,
      weather: {
        isRaining: false,
        isThundering: false
      }
    }),
    () => 100
  );

  assert.equal(adapter.hasSource(), true);
  assert.equal(adapter.isRuntimeVerified(), false);
  assert.equal(adapter.isAvailable(), false);
});

test("Missing source cannot produce a snapshot", () => {
  const adapter = new WorldRuntimeAdapter();

  assert.deepEqual(adapter.read(), {
    success: false,
    error: "runtime-source-unavailable"
  });
});

test("Injected source can produce test data without runtime verification", () => {
  const adapter = new WorldRuntimeAdapter(
    () => ({
      dimensionId: "minecraft:overworld",
      timeOfDay: 6000,
      day: 10,
      biomeId: null,
      weather: {
        isRaining: false,
        isThundering: false
      }
    }),
    () => 100
  );

  const result = adapter.read();

  assert.equal(result.success, true);
  assert.equal(adapter.isAvailable(), false);
});
