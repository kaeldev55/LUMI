import test from "node:test";
import assert from "node:assert/strict";

import {
  createWorldDataAvailability
} from "../scripts/interface/world-data-availability.js";

function expectedState(available, partial = false) {
  if (available !== true) {
    return "unavailable";
  }

  return partial === true
    ? "partial"
    : "available";
}

function expectedVitals(health, hunger) {
  if (health && hunger) {
    return "available";
  }

  if (health || hunger) {
    return "partial";
  }

  return "unavailable";
}

function expectedOverall(states) {
  if (states.every((state) => state === "available")) {
    return "available";
  }

  if (states.some((state) => state !== "unavailable")) {
    return "partial";
  }

  return "unavailable";
}

function createInput(bits) {
  return {
    identityAvailable: bits[0],
    positionAvailable: bits[1],
    dimensionAvailable: bits[2],
    healthAvailable: bits[3],
    hungerAvailable: bits[4],
    inventoryAvailable: bits[5],
    inventoryPartial: bits[6]
  };
}

test("All 128 availability combinations remain consistent", () => {
  for (let mask = 0; mask < 128; mask++) {
    const bits = Array.from(
      { length: 7 },
      (_, index) => Boolean(mask & (1 << index))
    );

    const input = createInput(bits);
    const result = createWorldDataAvailability(input);

    const expectedIdentity = expectedState(bits[0]);
    const expectedPosition = expectedState(bits[1]);
    const expectedDimension = expectedState(bits[2]);
    const expectedVitalsState = expectedVitals(
      bits[3],
      bits[4]
    );
    const expectedInventory = expectedState(
      bits[5],
      bits[6]
    );

    const expected = {
      identity: expectedIdentity,
      position: expectedPosition,
      dimension: expectedDimension,
      vitals: expectedVitalsState,
      inventory: expectedInventory
    };

    assert.deepEqual(
      {
        identity: result.identity,
        position: result.position,
        dimension: result.dimension,
        vitals: result.vitals,
        inventory: result.inventory
      },
      expected,
      `Category mismatch for combination ${mask}`
    );

    assert.equal(
      result.overall,
      expectedOverall(Object.values(expected)),
      `Overall mismatch for combination ${mask}`
    );
  }
});

test("Unavailable inventory cannot become partial", () => {
  const result = createWorldDataAvailability({
    identityAvailable: true,
    positionAvailable: true,
    dimensionAvailable: true,
    healthAvailable: true,
    hungerAvailable: true,
    inventoryAvailable: false,
    inventoryPartial: true
  });

  assert.equal(result.inventory, "unavailable");
  assert.equal(result.overall, "partial");
});

test("Available inventory remains available when not partial", () => {
  const result = createWorldDataAvailability({
    identityAvailable: true,
    positionAvailable: true,
    dimensionAvailable: true,
    healthAvailable: true,
    hungerAvailable: true,
    inventoryAvailable: true,
    inventoryPartial: false
  });

  assert.equal(result.inventory, "available");
  assert.equal(result.overall, "available");
});

test("One missing vital produces partial vitals", () => {
  const result = createWorldDataAvailability({
    identityAvailable: true,
    positionAvailable: true,
    dimensionAvailable: true,
    healthAvailable: true,
    hungerAvailable: false,
    inventoryAvailable: true,
    inventoryPartial: false
  });

  assert.equal(result.vitals, "partial");
  assert.equal(result.overall, "partial");
});

test("All unavailable categories produce unavailable overall state", () => {
  const result = createWorldDataAvailability({
    identityAvailable: false,
    positionAvailable: false,
    dimensionAvailable: false,
    healthAvailable: false,
    hungerAvailable: false,
    inventoryAvailable: false,
    inventoryPartial: false
  });

  assert.equal(result.overall, "unavailable");
});

test("Null input produces unavailable states", () => {
  const result = createWorldDataAvailability(null);

  assert.deepEqual(result, {
    identity: "unavailable",
    position: "unavailable",
    dimension: "unavailable",
    vitals: "unavailable",
    inventory: "unavailable",
    overall: "unavailable"
  });
});

test("Input object is not modified", () => {
  const input = {
    identityAvailable: true,
    positionAvailable: true,
    dimensionAvailable: true,
    healthAvailable: true,
    hungerAvailable: true,
    inventoryAvailable: true,
    inventoryPartial: false
  };

  const original = structuredClone(input);

  createWorldDataAvailability(input);

  assert.deepEqual(input, original);
});

test("Each calculation returns an independent result", () => {
  const input = {
    identityAvailable: true,
    positionAvailable: true,
    dimensionAvailable: true,
    healthAvailable: true,
    hungerAvailable: true,
    inventoryAvailable: true,
    inventoryPartial: false
  };

  const first = createWorldDataAvailability(input);
  const second = createWorldDataAvailability(input);

  assert.notEqual(first, second);

  first.identity = "unavailable";

  assert.equal(second.identity, "available");
});
