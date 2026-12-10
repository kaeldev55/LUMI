import test from "node:test";
import assert from "node:assert/strict";

import { LumiEventBus } from "../scripts/core/event-bus.js";
import {
  LumiConfigManager,
  lumiConfig
} from "../scripts/core/config.js";
import { LumiLogger } from "../scripts/core/logger.js";
import { LumiCore } from "../scripts/core/lumi-core.js";

test("Event Bus delivers events to subscribers", () => {
  const bus = new LumiEventBus();
  let received = null;

  bus.subscribe("test:event", payload => {
    received = payload;
  });

  bus.emit("test:event", { value: 42 });

  assert.deepEqual(received, { value: 42 });
  assert.equal(bus.getListenerCount(), 1);
});

test("Event Bus unsubscribe removes listener", () => {
  const bus = new LumiEventBus();
  let calls = 0;

  const unsubscribe = bus.subscribe(
    "test:event",
    () => calls++
  );

  unsubscribe();
  bus.emit("test:event", {});

  assert.equal(calls, 0);
  assert.equal(bus.getListenerCount(), 0);
});

test("Configuration validates and resets values", () => {
  const config = new LumiConfigManager();

  config.update("debugMode", true);
  assert.equal(config.get("debugMode"), true);

  assert.throws(
    () => config.update("maxLogEntries", 10),
    /maxLogEntries/
  );

  config.reset();

  assert.equal(config.get("debugMode"), false);
  assert.equal(config.get("maxLogEntries"), 200);
});

test("Logger respects configured level and storage limit", () => {
  const logger = new LumiLogger();

  lumiConfig.update("logLevel", "WARN");
  lumiConfig.update("maxLogEntries", 50);

  logger.info("test", "Hidden information");

  for (let i = 0; i < 55; i++) {
    logger.warn("test", `warning ${i}`);
  }

  assert.equal(logger.getCount(), 50);
  assert.equal(logger.getEntries()[0].level, "WARN");
  assert.equal(logger.getEntries()[0].message, "warning 5");

  lumiConfig.reset();
  logger.clear();
});

test("Core initializes registered modules once", () => {
  const core = new LumiCore();
  let initialized = 0;

  core.registerModule({
    id: "test-module",
    initialize() {
      initialized++;
    }
  });

  assert.equal(core.start(), "ready");
  assert.equal(core.start(), "ready");
  assert.equal(initialized, 1);

  const diagnostics = core.getDiagnostics();

  assert.equal(diagnostics.totalModules, 1);
  assert.equal(diagnostics.initializedModules, 1);
  assert.equal(diagnostics.failedModules, 0);
});

test("Core reports failed modules without stopping other modules", () => {
  const core = new LumiCore();
  let successfulModuleInitialized = false;

  core.registerModule({
    id: "failing-module",
    initialize() {
      throw new Error("Expected test failure");
    }
  });

  core.registerModule({
    id: "working-module",
    initialize() {
      successfulModuleInitialized = true;
    }
  });

  assert.equal(core.start(), "partial");
  assert.equal(successfulModuleInitialized, true);

  const diagnostics = core.getDiagnostics();

  assert.equal(diagnostics.totalModules, 2);
  assert.equal(diagnostics.failedModules, 1);
  assert.equal(diagnostics.initializedModules, 1);
});
