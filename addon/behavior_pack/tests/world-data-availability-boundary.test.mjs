import test from "node:test";
import assert from "node:assert/strict";

import {
  createWorldDataAvailability
} from "../scripts/interface/world-data-availability.js";

const UNAVAILABLE = {
  identity: "unavailable",
  position: "unavailable",
  dimension: "unavailable",
  vitals: "unavailable",
  inventory: "unavailable",
  overall: "unavailable"
};

function createCompleteInput() {
  return {
    identityAvailable: true,
    positionAvailable: true,
    dimensionAvailable: true,
    healthAvailable: true,
    hungerAvailable: true,
    inventoryAvailable: true,
    inventoryPartial: false
  };
}

test("Undefined input produces unavailable states", () => {
  assert.deepEqual(
    createWorldDataAvailability(undefined),
    UNAVAILABLE
  );
});

test("Null input produces unavailable states", () => {
  assert.deepEqual(
    createWorldDataAvailability(null),
    UNAVAILABLE
  );
});

test("Primitive inputs produce unavailable states", () => {
  const inputs = [
    "",
    "invalid",
    0,
    1,
    false,
    true,
    100n,
    Symbol("invalid")
  ];

  for (const input of inputs) {
    assert.deepEqual(
      createWorldDataAvailability(input),
      UNAVAILABLE
    );
  }
});

test("Array input produces unavailable states", () => {
  assert.deepEqual(
    createWorldDataAvailability([
      true,
      true,
      true
    ]),
    UNAVAILABLE
  );
});

test("Empty object produces unavailable states", () => {
  assert.deepEqual(
    createWorldDataAvailability({}),
    UNAVAILABLE
  );
});

test("Missing fields are treated as unavailable", () => {
  const result = createWorldDataAvailability({
    identityAvailable: true,
    positionAvailable: true
  });

  assert.equal(result.identity, "available");
  assert.equal(result.position, "available");
  assert.equal(result.dimension, "unavailable");
  assert.equal(result.vitals, "unavailable");
  assert.equal(result.inventory, "unavailable");
  assert.equal(result.overall, "partial");
});

test("Truthy strings are not treated as boolean true", () => {
  const result = createWorldDataAvailability({
    identityAvailable: "true",
    positionAvailable: "yes",
    dimensionAvailable: 1,
    healthAvailable: "true",
    hungerAvailable: true,
    inventoryAvailable: "true",
    inventoryPartial: "true"
  });

  assert.equal(result.identity, "unavailable");
  assert.equal(result.position, "unavailable");
  assert.equal(result.dimension, "unavailable");
  assert.equal(result.vitals, "partial");
  assert.equal(result.inventory, "unavailable");
  assert.equal(result.overall, "partial");
});

test("False and null values are not treated as available", () => {
  const result = createWorldDataAvailability({
    identityAvailable: false,
    positionAvailable: null,
    dimensionAvailable: false,
    healthAvailable: false,
    hungerAvailable: null,
    inventoryAvailable: false,
    inventoryPartial: false
  });

  assert.deepEqual(result, UNAVAILABLE);
});

test("Additional unknown fields do not affect classification", () => {
  const input = {
    ...createCompleteInput(),
    cloudConnected: false,
    fakeAvailability: true,
    unexpectedValue: "unknown"
  };

  const result = createWorldDataAvailability(input);

  assert.equal(result.overall, "available");
});

test("Frozen input can be classified safely", () => {
  const input = Object.freeze(createCompleteInput());

  const result = createWorldDataAvailability(input);

  assert.equal(result.overall, "available");
});

test("Frozen nested input is not required or modified", () => {
  const input = Object.freeze({
    identityAvailable: true,
    positionAvailable: false,
    dimensionAvailable: true,
    healthAvailable: true,
    hungerAvailable: false,
    inventoryAvailable: true,
    inventoryPartial: true
  });

  const original = { ...input };

  createWorldDataAvailability(input);

  assert.deepEqual(input, original);
});

test("Repeated malformed input does not contaminate later results", () => {
  createWorldDataAvailability(null);

  const result = createWorldDataAvailability(
    createCompleteInput()
  );

  assert.equal(result.overall, "available");
});
