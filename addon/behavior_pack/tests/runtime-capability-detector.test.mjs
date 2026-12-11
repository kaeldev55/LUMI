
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

test("Runtime detector marks explicitly detected capabilities as available", () => {
  const registry = createDefaultCapabilityRegistry();
  const detector = new RuntimeCapabilityDetector(registry);

  const results = detector.detect([
    {
      id: "player.read",
      description: "Player integration verified.",
      probe: () => true
    }
  ]);

  assert.equal(results[0].available, true);
  assert.equal(registry.isAvailable("player.read"), true);
});

test("Runtime detector marks explicitly missing capabilities as unavailable", () => {
  const registry = createDefaultCapabilityRegistry();
  const detector = new RuntimeCapabilityDetector(registry);

  detector.detect([
    {
      id: "player.read",
      description: "Player integration verified.",
      probe: () => false
    }
  ]);

  assert.equal(
    registry.get("player.read").status,
    "unavailable"
  );
});

test("Runtime detector handles probe exceptions safely", () => {
  const registry = createDefaultCapabilityRegistry();
  const detector = new RuntimeCapabilityDetector(registry);

  const results = detector.detect([
    {
      id: "world.read",
      description: "World integration verified.",
      probe: () => {
        throw new Error("Probe failure");
      }
    }
  ]);

  assert.equal(results[0].available, false);
  assert.match(results[0].reason, /failed safely/);
  assert.equal(
    registry.get("world.read").status,
    "unavailable"
  );
});

test("Runtime detector preserves capabilities it does not inspect", () => {
  const registry = createDefaultCapabilityRegistry();
  const detector = new RuntimeCapabilityDetector(registry);

  detector.detect([
    {
      id: "world.events",
      description: "World events detected.",
      probe: () => true
    }
  ]);

  assert.equal(
    registry.get("player.read").status,
    "unverified"
  );

  assert.equal(
    registry.get("world.read").status,
    "unverified"
  );

  assert.equal(
    registry.get("cloud.transport").status,
    "unavailable"
  );
});

test("Runtime checks only verify the world lifecycle event surface", () => {
  const checks = createRuntimeCapabilityChecks({
    afterEvents: {
      worldLoad: {}
    },
    getAllPlayers: () => [],
    getDimension: () => ({})
  });

  assert.equal(checks.length, 1);
  assert.equal(checks[0].id, "world.events");
  assert.equal(checks[0].probe(), true);
});

test("Runtime checks reject a missing world lifecycle event surface", () => {
  const checks = createRuntimeCapabilityChecks({});

  assert.equal(checks.length, 1);
  assert.equal(checks[0].probe(), false);
});
