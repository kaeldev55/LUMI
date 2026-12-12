import test from "node:test";
import assert from "node:assert/strict";

import {
  createWorldDataAvailability
} from "../scripts/interface/world-data-availability.js";

function createInput(overrides = {}) {
  return {
    identityAvailable: true,
    positionAvailable: true,
    dimensionAvailable: true,
    healthAvailable: true,
    hungerAvailable: true,
    inventoryAvailable: true,
    inventoryPartial: false,
    ...overrides
  };
}

test("REGRESSION: complete world data remains fully available", () => {
  const result = createWorldDataAvailability(createInput());

  assert.deepEqual(result, {
    identity: "available",
    position: "available",
    dimension: "available",
    vitals: "available",
    inventory: "available",
    overall: "available"
  });
});

test("REGRESSION: missing identity makes overall state partial", () => {
  const result = createWorldDataAvailability(
    createInput({ identityAvailable: false })
  );

  assert.equal(result.identity, "unavailable");
  assert.equal(result.overall, "partial");
});

test("REGRESSION: missing position makes overall state partial", () => {
  const result = createWorldDataAvailability(
    createInput({ positionAvailable: false })
  );

  assert.equal(result.position, "unavailable");
  assert.equal(result.overall, "partial");
});

test("REGRESSION: missing dimension makes overall state partial", () => {
  const result = createWorldDataAvailability(
    createInput({ dimensionAvailable: false })
  );

  assert.equal(result.dimension, "unavailable");
  assert.equal(result.overall, "partial");
});

test("REGRESSION: both vitals available remain available", () => {
  const result = createWorldDataAvailability(createInput({
    healthAvailable: true,
    hungerAvailable: true
  }));

  assert.equal(result.vitals, "available");
});

test("REGRESSION: health-only availability remains partial", () => {
  const result = createWorldDataAvailability(createInput({
    healthAvailable: true,
    hungerAvailable: false
  }));

  assert.equal(result.vitals, "partial");
  assert.equal(result.overall, "partial");
});

test("REGRESSION: hunger-only availability remains partial", () => {
  const result = createWorldDataAvailability(createInput({
    healthAvailable: false,
    hungerAvailable: true
  }));

  assert.equal(result.vitals, "partial");
  assert.equal(result.overall, "partial");
});

test("REGRESSION: unavailable vitals remain unavailable", () => {
  const result = createWorldDataAvailability(createInput({
    healthAvailable: false,
    hungerAvailable: false
  }));

  assert.equal(result.vitals, "unavailable");
  assert.equal(result.overall, "partial");
});

test("REGRESSION: complete inventory remains available", () => {
  const result = createWorldDataAvailability(createInput({
    inventoryAvailable: true,
    inventoryPartial: false
  }));

  assert.equal(result.inventory, "available");
});

test("REGRESSION: partial inventory remains partial", () => {
  const result = createWorldDataAvailability(createInput({
    inventoryAvailable: true,
    inventoryPartial: true
  }));

  assert.equal(result.inventory, "partial");
  assert.equal(result.overall, "partial");
});

test("REGRESSION: unavailable inventory cannot become partial", () => {
  const result = createWorldDataAvailability(createInput({
    inventoryAvailable: false,
    inventoryPartial: true
  }));

  assert.equal(result.inventory, "unavailable");
  assert.equal(result.overall, "partial");
});

test("REGRESSION: all unavailable categories remain unavailable", () => {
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

test("REGRESSION: overall state becomes available only when every category is available", () => {
  const result = createWorldDataAvailability(createInput());

  const categoryStates = [
    result.identity,
    result.position,
    result.dimension,
    result.vitals,
    result.inventory
  ];

  assert.ok(categoryStates.every(
    (state) => state === "available"
  ));

  assert.equal(result.overall, "available");
});

test("REGRESSION: output contains only documented categories", () => {
  const result = createWorldDataAvailability(createInput());

  assert.deepEqual(
    Object.keys(result).sort(),
    [
      "dimension",
      "identity",
      "inventory",
      "overall",
      "position",
      "vitals"
    ]
  );
});

test("REGRESSION: repeated calculations do not share mutable output", () => {
  const input = createInput();

  const first = createWorldDataAvailability(input);
  const second = createWorldDataAvailability(input);

  first.identity = "unavailable";

  assert.equal(second.identity, "available");
  assert.equal(second.overall, "available");
});

test("REGRESSION: previous invalid input does not affect valid input", () => {
  const invalid = createWorldDataAvailability(null);
  const valid = createWorldDataAvailability(createInput());

  assert.equal(invalid.overall, "unavailable");
  assert.equal(valid.overall, "available");
});
