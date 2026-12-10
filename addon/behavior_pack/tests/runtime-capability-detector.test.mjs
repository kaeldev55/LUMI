import test from "node:test";
import assert from "node:assert/strict";

import {
  createDefaultCapabilityRegistry
} from "../scripts/platform/default-capabilities.js";

import {
  RuntimeCapabilityDetector
} from "../scripts/platform/runtime-capability-detector.js";

import {
  createRuntimeCapabilityChecks
} from "../scripts/platform/runtime-checks.js";

test("Runtime detector marks detected APIs as available", () => {
  const registry = createDefaultCapabilityRegistry();
  const detector = new RuntimeCapabilityDetector(registry);

  const results = detector.detect([
    {
      id: "player.read",
      description: "Player API detected.",
      probe: () => true
    }
  ]);

  assert.equal(results[0].available, true);
  assert.equal(registry.isAvailable("player.read"), true);
});

test("Runtime detector marks missing APIs as unavailable", () => {
  const registry = createDefaultCapabilityRegistry();
  const detector = new RuntimeCapabilityDetector(registry);

  detector.detect([
    {
      id: "player.read",
      description: "Player API detected.",
      probe: () => false
    }
  ]);

  assert.equal(registry.get("player.read").status, "unavailable");
});

test("Runtime detector handles probe exceptions safely", () => {
  const registry = createDefaultCapabilityRegistry();
  const detector = new RuntimeCapabilityDetector(registry);

  const results = detector.detect([
    {
      id: "world.read",
      description: "World API detected.",
      probe: () => {
        throw new Error("Probe failure");
      }
    }
  ]);

  assert.equal(results[0].available, false);
  assert.match(results[0].reason, /failed safely/);
  assert.equal(registry.get("world.read").status, "unavailable");
});

test("Runtime detector preserves capabilities it does not inspect", () => {
  const registry = createDefaultCapabilityRegistry();
  const detector = new RuntimeCapabilityDetector(registry);

  detector.detect([
    {
      id: "player.read",
      description: "Player API detected.",
      probe: () => true
    }
  ]);

  assert.equal(registry.get("navigation").status, "unverified");
  assert.equal(registry.get("cloud.transport").status, "unavailable");
});

test("Runtime checks detect available Minecraft API surfaces", () => {
  const checks = createRuntimeCapabilityChecks({
    afterEvents: {
      worldLoad: {}
    },
    getAllPlayers: () => [],
    getDimension: () => ({})
  });

  assert.equal(checks.length, 3);
  assert.equal(checks.every(check => check.probe()), true);
});

test("Runtime checks detect missing Minecraft API surfaces", () => {
  const checks = createRuntimeCapabilityChecks({});

  assert.equal(checks.length, 3);
  assert.equal(checks.every(check => check.probe()), false);
});
