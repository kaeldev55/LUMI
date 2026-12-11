
import test from "node:test";
import assert from "node:assert/strict";

import {
  isValidWorldEnvironmentSnapshot
} from "../scripts/world/world-types.js";

import {
  WorldEnvironmentService
} from "../scripts/world/world-environment.js";

import {
  WorldRuntimeAdapter
} from "../scripts/world/world-runtime-adapter.js";

import {
  createWorldModule
} from "../scripts/core/modules/world.module.js";

const environment = {
  dimensionId: "minecraft:overworld",
  timeOfDay: 6000,
  day: 12,
  biomeId: "minecraft:plains",
  weather: {
    isRaining: false,
    isThundering: false
  }
};

function createModuleDependencies(adapter) {
  const updates = [];
  const logs = [];

  const capabilities = {
    update(id, status, reason) {
      updates.push({ id, status, reason });
    }
  };

  const logger = {
    info(module, message) {
      logs.push({ level: "info", module, message });
    },
    warn(module, message) {
      logs.push({ level: "warn", module, message });
    }
  };

  return {
    module: createWorldModule(adapter, capabilities, logger),
    updates,
    logs
  };
}

test("World foundation accepts a valid environment contract", () => {
  const service = new WorldEnvironmentService(
    () => environment,
    () => 1700000000000
  );

  const result = service.read();

  assert.equal(result.success, true);

  if (!result.success) return;

  assert.equal(
    isValidWorldEnvironmentSnapshot(result.snapshot),
    true
  );
});

test("World foundation preserves environment data through the adapter", () => {
  const adapter = new WorldRuntimeAdapter(
    () => environment,
    () => 1700000000000
  );

  const result = adapter.read();

  assert.equal(result.success, true);

  if (!result.success) return;

  assert.equal(
    result.snapshot.environment.dimensionId,
    "minecraft:overworld"
  );
  assert.equal(result.snapshot.environment.timeOfDay, 6000);
  assert.equal(result.snapshot.environment.day, 12);
  assert.equal(result.snapshot.environment.biomeId, "minecraft:plains");
  assert.deepEqual(result.snapshot.environment.weather, {
    isRaining: false,
    isThundering: false
  });
});

test("World foundation rejects invalid environment data", () => {
  const adapter = new WorldRuntimeAdapter(
    () => ({
      ...environment,
      timeOfDay: 24000
    }),
    () => 100
  );

  assert.deepEqual(adapter.read(), {
    success: false,
    error: "invalid-world-data"
  });
});

test("World foundation safely handles unavailable sources", () => {
  const adapter = new WorldRuntimeAdapter();

  assert.equal(adapter.isAvailable(), false);

  assert.deepEqual(adapter.read(), {
    success: false,
    error: "runtime-source-unavailable"
  });
});

test("World module keeps runtime capability unverified", () => {
  const adapter = new WorldRuntimeAdapter(
    () => environment,
    () => 1700000000000
  );

  const dependencies = createModuleDependencies(adapter);

  dependencies.module.initialize();

  assert.equal(dependencies.updates.length, 1);
  assert.equal(dependencies.updates[0].id, "world.read");
  assert.equal(dependencies.updates[0].status, "unverified");
});

test("World module reports missing source without claiming availability", () => {
  const adapter = new WorldRuntimeAdapter();
  const dependencies = createModuleDependencies(adapter);

  dependencies.module.initialize();

  assert.equal(dependencies.updates.length, 1);
  assert.equal(dependencies.updates[0].status, "unverified");
  assert.equal(dependencies.logs[0].level, "warn");
});

test("World snapshot does not share mutable weather data", () => {
  const service = new WorldEnvironmentService(
    () => environment,
    () => 100
  );

  const result = service.read();

  assert.equal(result.success, true);

  if (!result.success) return;

  assert.notEqual(
    result.snapshot.environment.weather,
    environment.weather
  );

  assert.deepEqual(environment.weather, {
    isRaining: false,
    isThundering: false
  });
});
