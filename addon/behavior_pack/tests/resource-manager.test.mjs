
import test from "node:test";
import assert from "node:assert/strict";

import {
  ModuleResourceManager
} from "../scripts/core/resource-manager.js";

test("starts with zero resources", () => {
  const manager = new ModuleResourceManager("test-module");

  assert.equal(manager.getResourceCount(), 0);
  assert.equal(manager.isCleaned(), false);
});

test("registers cleanup callbacks", () => {
  const manager = new ModuleResourceManager("test-module");

  manager.add(() => {});
  manager.add(() => {});

  assert.equal(manager.getResourceCount(), 2);
});

test("cleans resources in LIFO order", () => {
  const manager = new ModuleResourceManager("test-module");
  const calls = [];

  manager.add(() => calls.push("first"));
  manager.add(() => calls.push("second"));
  manager.add(() => calls.push("third"));

  manager.cleanup();

  assert.deepEqual(calls, [
    "third",
    "second",
    "first"
  ]);

  assert.equal(manager.getResourceCount(), 0);
  assert.equal(manager.isCleaned(), true);
});

test("does not clean resources twice", () => {
  const manager = new ModuleResourceManager("test-module");
  let calls = 0;

  manager.add(() => {
    calls++;
  });

  manager.cleanup();
  manager.cleanup();

  assert.equal(calls, 1);
});

test("continues cleanup after a callback fails", () => {
  const manager = new ModuleResourceManager("test-module");
  const calls = [];

  manager.add(() => calls.push("first"));

  manager.add(() => {
    throw new Error("Cleanup failure");
  });

  manager.add(() => calls.push("last"));

  manager.cleanup();

  assert.deepEqual(calls, [
    "last",
    "first"
  ]);

  const errors = manager.getCleanupErrors();

  assert.equal(errors.length, 1);
  assert.equal(errors[0].type, "resource-cleanup");
  assert.equal(errors[0].moduleId, "test-module");
  assert.equal(errors[0].message, "Cleanup failure");
});

test("returns defensive copies of cleanup errors", () => {
  const manager = new ModuleResourceManager("test-module");

  manager.add(() => {
    throw new Error("Test error");
  });

  manager.cleanup();

  const errors = manager.getCleanupErrors();
  errors.length = 0;

  assert.equal(manager.getCleanupErrors().length, 1);
});

test("rejects resource registration after cleanup", () => {
  const manager = new ModuleResourceManager("test-module");

  manager.cleanup();

  assert.throws(
    () => manager.add(() => {}),
    /Cannot register resources after cleanup/
  );
});

test("rejects invalid module IDs", () => {
  assert.throws(
    () => new ModuleResourceManager("INVALID ID"),
    /Invalid resource owner ID/
  );
});

test("rejects invalid cleanup callbacks", () => {
  const manager = new ModuleResourceManager("test-module");

  assert.throws(
    () => manager.add(null),
    /Cleanup callback must be a function/
  );
});
