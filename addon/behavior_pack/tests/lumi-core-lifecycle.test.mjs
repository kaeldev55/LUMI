
import test from "node:test";
import assert from "node:assert/strict";

import {
  LumiCore
} from "../scripts/core/lumi-core.js";

test("core starts successfully", () => {
  const core = new LumiCore();

  core.registerModule({
    id: "player",
    initialize() {}
  });

  assert.equal(core.start(), "ready");
  assert.equal(core.getState(), "ready");
});

test("core cannot start twice", () => {
  const core = new LumiCore();
  let initializationCount = 0;

  core.registerModule({
    id: "player",
    initialize() {
      initializationCount++;
    }
  });

  core.start();
  core.start();

  assert.equal(initializationCount, 1);
});

test("core reports partial state when a module fails", () => {
  const core = new LumiCore();

  core.registerModule({
    id: "player",
    initialize() {
      throw new Error("Player initialization failed");
    }
  });

  assert.equal(core.start(), "partial");
  assert.equal(core.getState(), "partial");
});

test("core skips modules with failed dependencies", () => {
  const core = new LumiCore();

  core.registerModule({
    id: "player",
    initialize() {
      throw new Error("Player failed");
    }
  });

  core.registerModule({
    id: "navigator",
    dependencies: ["player"],
    initialize() {
      throw new Error("Should not initialize");
    }
  });

  core.start();

  assert.deepEqual(core.getModuleStatuses(), {
    player: "failed",
    navigator: "skipped"
  });
});

test("core shuts down initialized modules", () => {
  const core = new LumiCore();
  let shutdownCalled = false;

  core.registerModule({
    id: "player",
    initialize() {},
    shutdown() {
      shutdownCalled = true;
    }
  });

  core.start();

  assert.equal(core.shutdown(), "stopped");
  assert.equal(shutdownCalled, true);
});

test("core shutdown is idempotent", () => {
  const core = new LumiCore();
  let shutdownCount = 0;

  core.registerModule({
    id: "player",
    initialize() {},
    shutdown() {
      shutdownCount++;
    }
  });

  core.start();
  core.shutdown();
  core.shutdown();

  assert.equal(shutdownCount, 1);
});

test("core cannot register modules after startup", () => {
  const core = new LumiCore();

  core.start();

  assert.throws(
    () => core.registerModule({
      id: "world",
      initialize() {}
    }),
    /cannot be registered after core startup/
  );
});

test("diagnostics reflect the current lifecycle state", () => {
  const core = new LumiCore();

  core.registerModule({
    id: "player",
    initialize() {}
  });

  core.start();

  assert.equal(core.getDiagnostics().state, "ready");

  core.shutdown();

  assert.equal(core.getDiagnostics().state, "stopped");
  assert.equal(core.getDiagnostics().stoppedModules, 1);
});

test("core can shut down after partial initialization", () => {
  const core = new LumiCore();
  let shutdownCalled = false;

  core.registerModule({
    id: "player",
    initialize() {},
    shutdown() {
      shutdownCalled = true;
    }
  });

  core.registerModule({
    id: "world",
    initialize() {
      throw new Error("World failed");
    }
  });

  core.start();
  core.shutdown();

  assert.equal(shutdownCalled, true);
  assert.equal(core.getState(), "stopped");
});

test("initialization snapshot is available", () => {
  const core = new LumiCore();

  core.registerModule({
    id: "player",
    initialize() {}
  });

  core.start();

  const snapshot = core.getInitializationSnapshot();

  assert.ok(snapshot);
  assert.equal(snapshot.state, "ready");
});
    
