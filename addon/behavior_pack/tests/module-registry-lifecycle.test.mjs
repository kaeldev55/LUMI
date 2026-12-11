
import test from "node:test";
import assert from "node:assert/strict";

import {
  ModuleRegistry
} from "../scripts/core/module-registry.js";

function createRegistry() {
  return new ModuleRegistry();
}

test("initializes registered modules", () => {
  const registry = createRegistry();
  let initialized = false;

  registry.register({
    id: "player",
    initialize() {
      initialized = true;
    }
  });

  registry.initializeAll();

  assert.equal(initialized, true);
  assert.equal(registry.getStatus().player, "initialized");
});

test("initializes modules in dependency order", () => {
  const registry = createRegistry();
  const calls = [];

  registry.register({
    id: "navigator",
    dependencies: ["world"],
    initialize() {
      calls.push("navigator");
    }
  });

  registry.register({
    id: "world",
    dependencies: ["player"],
    initialize() {
      calls.push("world");
    }
  });

  registry.register({
    id: "player",
    initialize() {
      calls.push("player");
    }
  });

  registry.initializeAll();

  assert.deepEqual(calls, [
    "player",
    "world",
    "navigator"
  ]);
});

test("skips modules when a dependency fails", () => {
  const registry = createRegistry();
  let dependentInitialized = false;

  registry.register({
    id: "player",
    initialize() {
      throw new Error("Player initialization failed");
    }
  });

  registry.register({
    id: "navigator",
    dependencies: ["player"],
    initialize() {
      dependentInitialized = true;
    }
  });

  registry.initializeAll();

  assert.equal(registry.getStatus().player, "failed");
  assert.equal(registry.getStatus().navigator, "skipped");
  assert.equal(dependentInitialized, false);
});

test("cleans resources after initialization failure", () => {
  const registry = createRegistry();
  let cleaned = false;

  registry.register({
    id: "player",
    initialize(context) {
      context.resources.add(() => {
        cleaned = true;
      });

      throw new Error("Initialization failed");
    }
  });

  registry.initializeAll();

  assert.equal(cleaned, true);
  assert.equal(registry.getStatus().player, "failed");
});

test("provides isolated resource scopes to modules", () => {
  const registry = createRegistry();
  let firstCleaned = false;
  let secondCleaned = false;

  registry.register({
    id: "module_one",
    initialize(context) {
      context.resources.add(() => {
        firstCleaned = true;
      });
    }
  });

  registry.register({
    id: "module_two",
    initialize(context) {
      context.resources.add(() => {
        secondCleaned = true;
      });
    }
  });

  registry.initializeAll();

  registry.shutdownAll();

  assert.equal(firstCleaned, true);
  assert.equal(secondCleaned, true);
});

test("shuts down modules in reverse initialization order", () => {
  const registry = createRegistry();
  const calls = [];

  registry.register({
    id: "player",
    initialize() {
      calls.push("init-player");
    },
    shutdown() {
      calls.push("stop-player");
    }
  });

  registry.register({
    id: "world",
    dependencies: ["player"],
    initialize() {
      calls.push("init-world");
    },
    shutdown() {
      calls.push("stop-world");
    }
  });

  registry.initializeAll();
  registry.shutdownAll();

  assert.deepEqual(calls, [
    "init-player",
    "init-world",
    "stop-world",
    "stop-player"
  ]);
});

test("continues shutdown when a module shutdown fails", () => {
  const registry = createRegistry();
  const calls = [];

  registry.register({
    id: "player",
    initialize() {},
    shutdown() {
      calls.push("player");
    }
  });

  registry.register({
    id: "world",
    dependencies: ["player"],
    initialize() {},
    shutdown() {
      calls.push("world");
      throw new Error("Shutdown failed");
    }
  });

  registry.initializeAll();
  registry.shutdownAll();

  assert.deepEqual(calls, ["world", "player"]);

  assert.equal(registry.getStatus().world, "stopped");
  assert.equal(registry.getStatus().player, "stopped");
});

test("rejects duplicate module registration", () => {
  const registry = createRegistry();

  registry.register({
    id: "player",
    initialize() {}
  });

  assert.throws(
    () => registry.register({
      id: "player",
      initialize() {}
    }),
    /Module already registered/
  );
});

test("rejects missing dependencies", () => {
  const registry = createRegistry();

  registry.register({
    id: "navigator",
    dependencies: ["world"],
    initialize() {}
  });

  assert.throws(
    () => registry.initializeAll(),
    /requires missing module/
  );
});

test("provides module diagnostics", () => {
  const registry = createRegistry();

  registry.register({
    id: "player",
    initialize() {}
  });

  registry.initializeAll();

  const diagnostics = registry.getDiagnostics();

  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].id, "player");
  assert.equal(diagnostics[0].status, "initialized");
});

test("reports lifecycle errors", () => {
  const registry = createRegistry();

  registry.register({
    id: "player",
    initialize() {
      throw new Error("Test initialization error");
    }
  });

  registry.initializeAll();

  const errors = registry.getLifecycleErrors();

  assert.equal(errors.length, 1);
  assert.equal(errors[0].type, "initialization");
  assert.equal(errors[0].moduleId, "player");
});
