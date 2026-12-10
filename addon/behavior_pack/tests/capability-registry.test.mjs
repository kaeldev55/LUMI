import test from "node:test";
import assert from "node:assert/strict";

import {
  CapabilityRegistry
} from "../scripts/platform/capability-registry.js";

import {
  createDefaultCapabilityRegistry
} from "../scripts/platform/default-capabilities.js";

test("Default registry contains six capabilities", () => {
  const registry = createDefaultCapabilityRegistry();

  assert.equal(registry.getCount(), 6);
});

test("Available capability is recognized", () => {
  const registry = createDefaultCapabilityRegistry();

  assert.equal(
    registry.isAvailable("world.events"),
    true
  );

  assert.equal(
    registry.isAvailable("player.read"),
    false
  );
});

test("Unknown capability returns undefined", () => {
  const registry = createDefaultCapabilityRegistry();

  assert.equal(
    registry.get("unknown.capability"),
    undefined
  );
});

test("Duplicate capability registration is rejected", () => {
  const registry = createDefaultCapabilityRegistry();

  assert.throws(
    () => registry.register({
      id: "world.events",
      description: "Duplicate",
      status: "available",
      reason: "Test"
    }),
    /already registered/
  );
});

test("Capability status can be updated", () => {
  const registry = createDefaultCapabilityRegistry();

  registry.update(
    "player.read",
    "available",
    "Player integration successfully validated."
  );

  assert.equal(
    registry.isAvailable("player.read"),
    true
  );
});

test("Unknown capability cannot be updated", () => {
  const registry = createDefaultCapabilityRegistry();

  assert.throws(
    () => registry.update(
      "unknown.capability",
      "available",
      "Test"
    ),
    /Unknown capability/
  );
});

test("Registry returns defensive copies", () => {
  const registry = createDefaultCapabilityRegistry();

  const capability = registry.get("world.events");

  assert.ok(capability);

  capability.status = "unavailable";

  assert.equal(
    registry.isAvailable("world.events"),
    true
  );
});

test("Invalid capability identifiers are rejected", () => {
  assert.throws(
    () => new CapabilityRegistry([
      {
        id: "INVALID ID",
        description: "Invalid",
        status: "unverified",
        reason: "Test"
      }
    ]),
    /Invalid capability ID/
  );
});

test("Empty capability reasons are rejected", () => {
  const registry = createDefaultCapabilityRegistry();

  assert.throws(
    () => registry.update(
      "player.read",
      "unavailable",
      ""
    ),
    /Invalid capability reason/
  );
});
