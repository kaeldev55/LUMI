
import test from "node:test";
import assert from "node:assert/strict";

import {
  ModuleDependencyResolver,
  DependencyResolutionError
} from "../scripts/core/module-dependency-resolver.js";

const resolver = new ModuleDependencyResolver();

test("resolves modules without dependencies", () => {
  const modules = [
    { id: "player" },
    { id: "world" },
    { id: "logger" }
  ];

  const result = resolver.resolve(modules);

  assert.deepEqual(
    result.map(module => module.id),
    ["player", "world", "logger"]
  );
});

test("resolves dependencies in correct order", () => {
  const modules = [
    { id: "navigator", dependencies: ["world"] },
    { id: "world", dependencies: ["player"] },
    { id: "player" }
  ];

  const result = resolver.resolve(modules);

  assert.deepEqual(
    result.map(module => module.id),
    ["player", "world", "navigator"]
  );
});

test("supports multiple dependencies", () => {
  const modules = [
    {
      id: "navigator",
      dependencies: ["player", "world"]
    },
    { id: "world", dependencies: ["player"] },
    { id: "player" }
  ];

  const result = resolver.resolve(modules);

  assert.deepEqual(
    result.map(module => module.id),
    ["player", "world", "navigator"]
  );
});

test("preserves registration order when dependencies allow it", () => {
  const modules = [
    { id: "logger" },
    { id: "player" },
    { id: "world", dependencies: ["player"] }
  ];

  const result = resolver.resolve(modules);

  assert.deepEqual(
    result.map(module => module.id),
    ["logger", "player", "world"]
  );
});

test("rejects duplicate module IDs", () => {
  const modules = [
    { id: "player" },
    { id: "player" }
  ];

  assert.throws(
    () => resolver.resolve(modules),
    error =>
      error instanceof DependencyResolutionError &&
      error.code === "duplicate-module"
  );
});

test("rejects missing dependencies", () => {
  const modules = [
    { id: "navigator", dependencies: ["world"] }
  ];

  assert.throws(
    () => resolver.resolve(modules),
    error =>
      error instanceof DependencyResolutionError &&
      error.code === "missing-dependency"
  );
});

test("rejects self dependencies", () => {
  const modules = [
    { id: "player", dependencies: ["player"] }
  ];

  assert.throws(
    () => resolver.resolve(modules),
    error =>
      error instanceof DependencyResolutionError &&
      error.code === "circular-dependency"
  );
});

test("detects circular dependencies", () => {
  const modules = [
    { id: "player", dependencies: ["world"] },
    { id: "world", dependencies: ["navigator"] },
    { id: "navigator", dependencies: ["player"] }
  ];

  assert.throws(
    () => resolver.resolve(modules),
    error =>
      error instanceof DependencyResolutionError &&
      error.code === "circular-dependency"
  );
});

test("rejects duplicate dependencies", () => {
  const modules = [
    {
      id: "navigator",
      dependencies: ["player", "player"]
    },
    { id: "player" }
  ];

  assert.throws(
    () => resolver.resolve(modules),
    error =>
      error instanceof DependencyResolutionError &&
      error.code === "invalid-dependencies"
  );
});

test("rejects invalid module IDs", () => {
  const modules = [
    { id: "INVALID ID" }
  ];

  assert.throws(
    () => resolver.resolve(modules),
    error =>
      error instanceof DependencyResolutionError &&
      error.code === "invalid-module-id"
  );
});
