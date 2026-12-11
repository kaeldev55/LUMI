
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

import {
  createEnvironmentProfile
} from "../scripts/platform/environment-profile.js";

import {
  EnvironmentProfileStore
} from "../scripts/platform/environment-profile-instance.js";

test("Platform foundation completes an honest detection cycle", () => {
  const registry = createDefaultCapabilityRegistry();
  const detector = new RuntimeCapabilityDetector(registry);

  const mockWorldApi = {
    afterEvents: {
      worldLoad: {}
    },
    getAllPlayers() {
      return [];
    },
    getDimension() {
      return {};
    }
  };

  const results = detector.detect(
    createRuntimeCapabilityChecks(mockWorldApi)
  );

  assert.equal(results.length, 1);
  assert.equal(results[0].id, "world.events");
  assert.equal(results[0].available, true);

  const profile = createEnvironmentProfile(
    "ready",
    registry.list(),
    12345
  );

  const store = new EnvironmentProfileStore();
  store.set(profile);

  const savedProfile = store.get();

  assert.ok(savedProfile);
  assert.equal(savedProfile.platformStatus, "ready");
  assert.equal(savedProfile.detectedAt, 12345);

  assert.ok(
    savedProfile.availableCapabilities.includes("world.events")
  );

  assert.ok(
    savedProfile.unverifiedCapabilities.includes("player.read")
  );

  assert.ok(
    savedProfile.unverifiedCapabilities.includes("world.read")
  );

  assert.ok(
    savedProfile.unavailableCapabilities.includes("cloud.transport")
  );

  assert.ok(
    savedProfile.unverifiedCapabilities.includes("navigation")
  );

  assert.ok(
    savedProfile.unverifiedCapabilities.includes("ui.floating-overlay")
  );
});

test("Missing world event API is unavailable without false positives", () => {
  const registry = createDefaultCapabilityRegistry();
  const detector = new RuntimeCapabilityDetector(registry);

  const results = detector.detect(
    createRuntimeCapabilityChecks({})
  );

  assert.equal(results.length, 1);
  assert.equal(results[0].available, false);

  assert.equal(
    registry.get("world.events").status,
    "unavailable"
  );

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

  assert.equal(
    registry.get("navigation").status,
    "unverified"
  );
});

test("Environment profile preserves all capability categories", () => {
  const registry = createDefaultCapabilityRegistry();

  const profile = createEnvironmentProfile(
    "initializing",
    registry.list(),
    500
  );

  const total =
    profile.availableCapabilities.length +
    profile.unavailableCapabilities.length +
    profile.unverifiedCapabilities.length;

  assert.equal(total, profile.capabilityCount);
  assert.equal(profile.platformStatus, "initializing");
});

test("Stored profile cannot be modified through returned references", () => {
  const store = new EnvironmentProfileStore();

  store.set(
    createEnvironmentProfile(
      "ready",
      createDefaultCapabilityRegistry().list(),
      1000
    )
  );

  const firstRead = store.get();

  firstRead.availableCapabilities.push("fake.entry");
  firstRead.unverifiedCapabilities.length = 0;

  const secondRead = store.get();

  assert.ok(secondRead);

  assert.equal(
    secondRead.availableCapabilities.includes("fake.entry"),
    false
  );

  assert.ok(
    secondRead.unverifiedCapabilities.length > 0
  );
});
