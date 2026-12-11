
import test from "node:test";
import assert from "node:assert/strict";

import {
  ModuleRegistry
} from "../scripts/core/module-registry.js";

test("empty registry initializes successfully", () => {
  const registry = new ModuleRegistry();

  registry.initializeAll();

  assert.equal(registry.getLifecycleState(), "ready");
  assert.equal(registry.getCount(), 0);
});

test("empty registry can shut down safely", () => {
  const registry = new ModuleRegistry();

  registry.initializeAll();
  registry.shutdownAll();

  assert.equal(registry.getLifecycleState(), "stopped");
});

test("initialization cannot run twice", () => {
  const registry = new ModuleRegistry();
  let count = 0;

  registry.register({
    id: "player",
    initialize() {
      count++;
    }
  });

  registry.initializeAll();

  assert.throws(
    () => registry.initializeAll(),
    /Cannot initialize registry/
  );

  assert.equal(count, 1);
});

test("shutdown before initialization leaves registry idle", () => {
  const registry = new ModuleRegistry();

  registry.shutdownAll();

  assert.equal(registry.getLifecycleState(), "idle");
});

test("independent modules continue after another module fails", () => {
  const registry = new ModuleRegistry();
  let independentInitialized = false;

  registry.register({
    id: "broken_module",
    initialize() {
      throw new Error("Expected failure");
    }
  });

  registry.register({
    id: "independent_module",
    initialize() {
      independentInitialized = true;
    }
  });

  registry.initializeAll();

  assert.equal(independentInitialized, true);
  assert.equal(registry.getStatus().broken_module, "failed");
  assert.equal(
    registry.getStatus().independent_module,
    "initialized"
  );
  assert.equal(registry.getLifecycleState(), "partial");
});

test("transitive dependents are skipped after dependency failure", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "player",
    initialize() {
      throw new Error("Player unavailable");
    }
  });

  registry.register({
    id: "world",
    dependencies: ["player"],
    initialize() {}
  });

  registry.register({
    id: "navigator",
    dependencies: ["world"],
    initialize() {}
  });

  registry.initializeAll();

  const statuses = registry.getStatus();

  assert.equal(statuses.player, "failed");
  assert.equal(statuses.world, "skipped");
  assert.equal(statuses.navigator, "skipped");
});

test("shutdown cleans resources even when module shutdown fails", () => {
  const registry = new ModuleRegistry();
  let cleaned = false;

  registry.register({
    id: "player",
    initialize(context) {
      context.resources.add(() => {
        cleaned = true;
      });
    },
    shutdown() {
      throw new Error("Shutdown failure");
    }
  });

  registry.initializeAll();
  registry.shutdownAll();

  assert.equal(cleaned, true);
  assert.equal(registry.getStatus().player, "stopped");
});

test("shutdown failure remains visible in diagnostics", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "player",
    initialize() {},
    shutdown() {
      throw new Error("Shutdown failure");
    }
  });

  registry.initializeAll();
  registry.shutdownAll();

  const diagnostics = registry.getDiagnostics();

  assert.equal(diagnostics[0].status, "stopped");
  assert.equal(diagnostics[0].error, "Shutdown failure");
});

test("shutdown is idempotent", () => {
  const registry = new ModuleRegistry();
  let shutdownCount = 0;

  registry.register({
    id: "player",
    initialize() {},
    shutdown() {
      shutdownCount++;
    }
  });

  registry.initializeAll();
  registry.shutdownAll();
  registry.shutdownAll();

  assert.equal(shutdownCount, 1);
});

test("modules cannot be registered after shutdown", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "player",
    initialize() {}
  });

  registry.initializeAll();
  registry.shutdownAll();

  assert.throws(
    () => registry.register({
      id: "world",
      initialize() {}
    }),
    /cannot be registered after registry startup/i
  );
});
    
