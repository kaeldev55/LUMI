import test from "node:test";
import assert from "node:assert/strict";

import {
  createEnvironmentProfile
} from "../scripts/platform/environment-profile.js";

import {
  EnvironmentProfileStore
} from "../scripts/platform/environment-profile-instance.js";

import {
  createDefaultCapabilityRegistry
} from "../scripts/platform/default-capabilities.js";

test("Environment profile categorizes capabilities", () => {
  const registry = createDefaultCapabilityRegistry();

  const profile = createEnvironmentProfile(
    "ready",
    registry.list(),
    1000
  );

  assert.equal(profile.environment, "minecraft-bedrock-script-api");
  assert.equal(profile.platformStatus, "ready");
  assert.equal(profile.capabilityCount, 6);
  assert.ok(profile.availableCapabilities.includes("world.events"));
  assert.ok(profile.unavailableCapabilities.includes("cloud.transport"));
  assert.ok(profile.unverifiedCapabilities.includes("navigation"));
  assert.equal(profile.detectedAt, 1000);
});

test("Environment profile rejects invalid timestamps", () => {
  assert.throws(
    () => createEnvironmentProfile("ready", [], -1),
    /Invalid environment detection timestamp/
  );

  assert.throws(
    () => createEnvironmentProfile("ready", [], Number.NaN),
    /Invalid environment detection timestamp/
  );
});

test("Profile store returns defensive copies", () => {
  const store = new EnvironmentProfileStore();

  store.set(
    createEnvironmentProfile(
      "ready",
      createDefaultCapabilityRegistry().list(),
      1000
    )
  );

  const profile = store.get();

  assert.ok(profile);

  profile.availableCapabilities.push("fake.capability");

  assert.equal(
    store.get().availableCapabilities.includes("fake.capability"),
    false
  );
});

test("Profile store reports readiness correctly", () => {
  const store = new EnvironmentProfileStore();

  assert.equal(store.isReady(), false);

  store.set(createEnvironmentProfile("ready", [], 1000));

  assert.equal(store.isReady(), true);

  store.set(createEnvironmentProfile("unavailable", [], 2000));

  assert.equal(store.isReady(), false);
});

test("Profile store can be cleared", () => {
  const store = new EnvironmentProfileStore();

  store.set(createEnvironmentProfile("ready", [], 1000));
  store.clear();

  assert.equal(store.get(), undefined);
  assert.equal(store.isReady(), false);
});
