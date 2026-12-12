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

test("Reports no source when no runtime source exists", () => {
  const adapter = new WorldRuntimeAdapter();

  assert.equal(adapter.hasSource(), false);
  assert.equal(adapter.isRuntimeVerified(), false);
  assert.equal(adapter.isAvailable(), false);

  assert.deepEqual(adapter.read(), {
    success: false,
    error: "runtime-source-unavailable"
  });
});

test("Injected source does not count as verified runtime", () => {
  const adapter = new WorldRuntimeAdapter(
    () => validEnvironment,
    () => 100
  );

  assert.equal(adapter.hasSource(), true);
  assert.equal(adapter.isRuntimeVerified(), false);
  assert.equal(adapter.isAvailable(), false);
});

test("Reads a valid injected environment snapshot", () => {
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

  assert.equal(adapter.hasSource(), true);
  assert.equal(adapter.isAvailable(), false);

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

test("Rejects invalid source constructor arguments", () => {
  assert.throws(
    () => new WorldRuntimeAdapter("invalid"),
    /Invalid world runtime source/
  );
});

test("Rejects invalid clock constructor arguments", () => {
  assert.throws(
    () => new WorldRuntimeAdapter(
      () => validEnvironment,
      "invalid"
    ),
    /Invalid world runtime clock/
  );
});

test("Repeated reads preserve source availability state", () => {
  const adapter = new WorldRuntimeAdapter(
    () => validEnvironment,
    () => 100
  );

  adapter.read();
  adapter.read();

  assert.equal(adapter.hasSource(), true);
  assert.equal(adapter.isRuntimeVerified(), false);
  assert.equal(adapter.isAvailable(), false);
});
