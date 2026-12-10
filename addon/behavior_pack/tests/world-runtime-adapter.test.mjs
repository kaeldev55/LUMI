
import test from "node:test";
import assert from "node:assert/strict";

import {
  WorldRuntimeAdapter
} from "../scripts/world/world-runtime-adapter.js";

const validEnvironment = {
  dimensionId: "minecraft:overworld",
  timeOfDay: 6000,
  day: 12,
  biomeId: "minecraft:plains",
  weather: {
    isRaining: false,
    isThundering: false
  }
};

test("Reports unavailable when no runtime source exists", () => {
  const adapter = new WorldRuntimeAdapter();

  assert.equal(adapter.isAvailable(), false);

  assert.deepEqual(adapter.read(), {
    success: false,
    error: "runtime-source-unavailable"
  });
});

test("Reports available when a runtime source is provided", () => {
  const adapter = new WorldRuntimeAdapter(
    () => validEnvironment,
    () => 100
  );

  assert.equal(adapter.isAvailable(), true);
});

test("Reads a valid environment snapshot", () => {
  const adapter = new WorldRuntimeAdapter(
    () => validEnvironment,
    () => 1700000000000
  );

  const result = adapter.read();

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(
      result.snapshot.environment.dimensionId,
      "minecraft:overworld"
    );
    assert.equal(result.snapshot.capturedAt, 1700000000000);
  }
});

test("Preserves runtime source failures", () => {
  const adapter = new WorldRuntimeAdapter(() => {
    throw new Error("Runtime unavailable");
  });

  assert.deepEqual(adapter.read(), {
    success: false,
    error: "world-source-failed"
  });
});

test("Rejects invalid runtime data", () => {
  const adapter = new WorldRuntimeAdapter(
    () => ({
      ...validEnvironment,
      timeOfDay: 24000
    }),
    () => 100
  );

  assert.deepEqual(adapter.read(), {
    success: false,
    error: "invalid-world-data"
  });
});

test("Rejects an invalid runtime clock", () => {
  const adapter = new WorldRuntimeAdapter(
    () => validEnvironment,
    () => -1
  );

  assert.deepEqual(adapter.read(), {
    success: false,
    error: "invalid-world-data"
  });
});
