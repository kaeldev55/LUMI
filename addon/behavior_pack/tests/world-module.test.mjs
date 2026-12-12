import test from "node:test";
import assert from "node:assert/strict";

import {
  createWorldModule,
  worldModule
} from "../scripts/core/modules/world.module.js";

import {
  WorldRuntimeAdapter
} from "../scripts/world/world-runtime-adapter.js";

const sampleEnvironment = {
  dimensionId: "minecraft:overworld",
  timeOfDay: 6000,
  day: 12,
  biomeId: "minecraft:plains",
  weather: {
    isRaining: false,
    isThundering: false
  }
};

function createDependencies(adapter) {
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

test("World module uses the expected module ID", () => {
  assert.equal(worldModule.id, "world");
});

test("World module keeps capability unverified without a source", () => {
  const dependencies = createDependencies(
    new WorldRuntimeAdapter()
  );

  dependencies.module.initialize();

  assert.equal(dependencies.updates.length, 1);
  assert.equal(dependencies.updates[0].status, "unverified");
  assert.equal(dependencies.logs[0].level, "warn");
});

test("Injected snapshot never automatically verifies runtime", () => {
  const adapter = new WorldRuntimeAdapter(
    () => sampleEnvironment,
    () => 1700000000000
  );

  const dependencies = createDependencies(adapter);

  dependencies.module.initialize();

  assert.equal(dependencies.updates.length, 1);
  assert.equal(dependencies.updates[0].status, "unverified");

  assert.equal(dependencies.logs.length, 1);
  assert.equal(dependencies.logs[0].level, "info");
  assert.match(
    dependencies.logs[0].message,
    /minecraft:overworld/
  );
});

test("World module handles source failures safely", () => {
  const adapter = new WorldRuntimeAdapter(() => {
    throw new Error("Source failure");
  });

  const dependencies = createDependencies(adapter);

  dependencies.module.initialize();

  assert.equal(dependencies.updates[0].status, "unverified");
  assert.equal(dependencies.logs[0].level, "warn");
  assert.match(
    dependencies.logs[0].message,
    /world-source-failed/
  );
});

test("World module handles invalid injected data safely", () => {
  const adapter = new WorldRuntimeAdapter(
    () => ({
      ...sampleEnvironment,
      timeOfDay: -1
    })
  );

  const dependencies = createDependencies(adapter);

  dependencies.module.initialize();

  assert.equal(dependencies.updates[0].status, "unverified");
  assert.equal(dependencies.logs[0].level, "warn");
  assert.match(
    dependencies.logs[0].message,
    /invalid-world-data/
  );
});
