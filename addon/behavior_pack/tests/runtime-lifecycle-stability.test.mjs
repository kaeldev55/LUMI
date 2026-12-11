
import test from "node:test";
import assert from "node:assert/strict";

import {
  ModuleRegistry
} from "../scripts/core/module-registry.js";

import {
  LumiCore
} from "../scripts/core/lumi-core.js";

test("required module failure marks registry as failed", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "core_module",
    required: true,
    initialize() {
      throw new Error("Required module failed");
    }
  });

  registry.initializeAll();

  assert.equal(
    registry.getLifecycleState(),
    "failed"
  );

  assert.equal(
    registry.getStatus().core_module,
    "failed"
  );
});

test("optional module failure marks registry as partial", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "optional_module",
    required: false,
    initialize() {
      throw new Error("Optional module failed");
    }
  });

  registry.initializeAll();

  assert.equal(
    registry.getLifecycleState(),
    "partial"
  );
});

test("independent modules initialize after required failure", () => {
  const registry = new ModuleRegistry();

  let independentInitialized = false;

  registry.register({
    id: "required_module",
    required: true,
    initialize() {
      throw new Error("Required failure");
    }
  });

  registry.register({
    id: "independent_module",
    required: false,
    initialize() {
      independentInitialized = true;
    }
  });

  registry.initializeAll();

  assert.equal(independentInitialized, true);

  assert.equal(
    registry.getStatus().required_module,
    "failed"
  );

  assert.equal(
    registry.getStatus().independent_module,
    "initialized"
  );

  assert.equal(
    registry.getLifecycleState(),
    "failed"
  );
});

test("required dependent module failure marks registry as failed", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "optional_base",
    required: false,
    initialize() {
      throw new Error("Base unavailable");
    }
  });

  registry.register({
    id: "required_dependent",
    required: true,
    dependencies: ["optional_base"],
    initialize() {}
  });

  registry.initializeAll();

  assert.equal(
    registry.getStatus().required_dependent,
    "skipped"
  );

  assert.equal(
    registry.getLifecycleState(),
    "failed"
  );
});

test("shutdown cleanup error marks registry as failed", () => {
  const registry = new ModuleRegistry();

  registry.register({
    id: "resource_module",
    initialize(context) {
      context.resources.add(() => {
        throw new Error("Resource cleanup failed");
      });
    }
  });

  registry.initializeAll();
  registry.shutdownAll();

  assert.equal(
    registry.getLifecycleState(),
    "failed"
  );

  assert.equal(
    registry.getStatus().resource_module,
    "stopped"
  );

  assert.equal(
    registry.getLifecycleErrors().some(
      error =>
        error.type === "resource-cleanup" &&
        error.message === "Resource cleanup failed"
    ),
    true
  );
});

test("core reports failed when a required module fails", () => {
  const core = new LumiCore();

  core.registerModule({
    id: "required_module",
    required: true,
    initialize() {
      throw new Error("Required startup failure");
    }
  });

  assert.equal(core.start(), "failed");
  assert.equal(core.getState(), "failed");
});

test("core reports partial when an optional module fails", () => {
  const core = new LumiCore();

  core.registerModule({
    id: "optional_module",
    required: false,
    initialize() {
      throw new Error("Optional startup failure");
    }
  });

  assert.equal(core.start(), "partial");
  assert.equal(core.getState(), "partial");
});

test("core reports failed when shutdown cleanup fails", () => {
  const core = new LumiCore();

  core.registerModule({
    id: "resource_module",
    initialize(context) {
      context.resources.add(() => {
        throw new Error("Cleanup failure");
      });
    }
  });

  assert.equal(core.start(), "ready");
  assert.equal(core.shutdown(), "failed");
  assert.equal(core.getState(), "failed");
});
        
