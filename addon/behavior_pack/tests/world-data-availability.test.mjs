import test from "node:test";
import assert from "node:assert/strict";

import {
  createWorldDataAvailability
} from "../scripts/interface/world-data-availability.js";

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

test("Complete world data returns available status", () => {
  const result = createWorldDataAvailability(
    createCompleteInput()
  );

  assert.deepEqual(result, {
    identity: "available",
    position: "available",
    dimension: "available",
    vitals: "available",
    inventory: "available",
    overall: "available"
  });
});

test("Missing player identity produces partial overall status", () => {
  const input = createCompleteInput();
  input.identityAvailable = false;

  const result = createWorldDataAvailability(input);

  assert.equal(result.identity, "unavailable");
  assert.equal(result.overall, "partial");
});

test("Missing coordinates produce partial overall status", () => {
  const input = createCompleteInput();
  input.positionAvailable = false;

  const result = createWorldDataAvailability(input);

  assert.equal(result.position, "unavailable");
  assert.equal(result.overall, "partial");
});

test("Missing dimension produces partial overall status", () => {
  const input = createCompleteInput();
  input.dimensionAvailable = false;

  const result = createWorldDataAvailability(input);

  assert.equal(result.dimension, "unavailable");
  assert.equal(result.overall, "partial");
});

test("One available vital produces partial vitals status", () => {
  const input = createCompleteInput();
  input.hungerAvailable = false;

  const result = createWorldDataAvailability(input);

  assert.equal(result.vitals, "partial");
  assert.equal(result.overall, "partial");
});

test("Unavailable vitals do not count as available", () => {
  const input = createCompleteInput();
  input.healthAvailable = false;
  input.hungerAvailable = false;

  const result = createWorldDataAvailability(input);

  assert.equal(result.vitals, "unavailable");
  assert.equal(result.overall, "partial");
});

test("Partially scanned inventory produces partial status", () => {
  const input = createCompleteInput();
  input.inventoryPartial = true;

  const result = createWorldDataAvailability(input);

  assert.equal(result.inventory, "partial");
  assert.equal(result.overall, "partial");
});

test("Unavailable inventory produces partial overall status", () => {
  const input = createCompleteInput();
  input.inventoryAvailable = false;

  const result = createWorldDataAvailability(input);

  assert.equal(result.inventory, "unavailable");
  assert.equal(result.overall, "partial");
});

test("All unavailable data produces unavailable overall status", () => {
  const result = createWorldDataAvailability({
    identityAvailable: false,
    positionAvailable: false,
    dimensionAvailable: false,
    healthAvailable: false,
    hungerAvailable: false,
    inventoryAvailable: false,
    inventoryPartial: false
  });

  assert.deepEqual(result, {
    identity: "unavailable",
    position: "unavailable",
    dimension: "unavailable",
    vitals: "unavailable",
    inventory: "unavailable",
    overall: "unavailable"
  });
});

test("Invalid input safely produces unavailable states", () => {
  const result = createWorldDataAvailability(null);

  assert.equal(result.overall, "unavailable");
  assert.equal(result.identity, "unavailable");
  assert.equal(result.inventory, "unavailable");
});
