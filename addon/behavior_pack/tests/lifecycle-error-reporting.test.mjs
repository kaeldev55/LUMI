
import test from "node:test";
import assert from "node:assert/strict";

import {
  ModuleRegistry
} from "../scripts/core/module-registry.js";

test("records module initialization errors", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "player",
    initialize() {
      throw new Error("Player initialization failed");
    }
  });

  registry.initializeAll();

  const errors = registry.getLifecycleErrors();

  assert.equal(errors.length, 1);
  assert.equal(errors[0].type, "initialization");
  assert.equal(errors[0].moduleId, "player");
  assert.equal(
    errors[0].message,
    "Player initialization failed"
  );
});

test("records dependency errors", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "player",
    initialize() {
      throw new Error("Player unavailable");
    }
  });

  registry.register({
    id: "navigator",
    dependencies: ["player"],
    initialize() {}
  });

  registry.initializeAll();

  const errors = registry.getLifecycleErrors();

  assert.equal(errors.length, 2);
  assert.equal(
    errors.some(error => error.type === "dependency"),
    true
  );
});

test("records module shutdown errors", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "player",
    initialize() {},
    shutdown() {
      throw new Error("Shutdown failed");
    }
  });

  registry.initializeAll();
  registry.shutdownAll();

  const errors = registry.getLifecycleErrors();

  assert.equal(errors.length, 1);
  assert.equal(errors[0].type, "shutdown");
  assert.equal(errors[0].moduleId, "player");
  assert.equal(errors[0].message, "Shutdown failed");
});

test("records resource cleanup errors", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "player",
    initialize(context) {
      context.resources.add(() => {
        throw new Error("Cleanup failed");
      });
    }
  });

  registry.initializeAll();
  registry.shutdownAll();

  const errors = registry.getLifecycleErrors();

  assert.equal(
    errors.some(error => error.type === "resource-cleanup"),
    true
  );

  assert.equal(
    errors.some(error => error.message === "Cleanup failed"),
    true
  );
});

test("returns defensive copies of lifecycle errors", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "player",
    initialize() {
      throw new Error("Initialization failed");
    }
  });

  registry.initializeAll();

  const first = registry.getLifecycleErrors();
  first.length = 0;

  const second = registry.getLifecycleErrors();

  assert.equal(second.length, 1);
});

test("preserves errors from multiple lifecycle stages", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "player",
    initialize(context) {
      context.resources.add(() => {
        throw new Error("Cleanup failed");
      });
    },
    shutdown() {
      throw new Error("Shutdown failed");
    }
  });

  registry.initializeAll();
  registry.shutdownAll();

  const errors = registry.getLifecycleErrors();

  assert.equal(
    errors.some(error => error.type === "shutdown"),
    true
  );

  assert.equal(
    errors.some(error => error.type === "resource-cleanup"),
    true
  );
});
