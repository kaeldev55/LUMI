import test from "node:test";
import assert from "node:assert/strict";

import {
  summarizePlayerInventory,
  formatInventorySummary
} from "../scripts/interface/inventory-summary-formatter.js";

function createSnapshot(items, overrides = {}) {
  return {
    available: true,
    partial: false,
    truncated: false,
    totalSlots: items.length + 2,
    scannedSlots: items.length + 2,
    occupiedSlots: items.length,
    emptySlots: 2,
    failedSlots: 0,
    items,
    ...overrides
  };
}

test("Maximum safe item amount is accepted", () => {
  const snapshot = createSnapshot([
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: Number.MAX_SAFE_INTEGER
    }
  ]);

  const summary = summarizePlayerInventory(snapshot);

  assert.equal(summary.totalItems, Number.MAX_SAFE_INTEGER);
  assert.equal(summary.partial, false);
});

test("Unsafe aggregate amount is rejected safely", () => {
  const snapshot = createSnapshot([
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: Number.MAX_SAFE_INTEGER
    },
    {
      slot: 1,
      typeId: "minecraft:diamond",
      amount: 1
    }
  ], {
    totalSlots: 4,
    scannedSlots: 4,
    occupiedSlots: 2,
    emptySlots: 2
  });

  const summary = summarizePlayerInventory(snapshot);

  assert.equal(summary.partial, true);
  assert.equal(Number.isSafeInteger(summary.totalItems), true);
  assert.equal(summary.totalItems, Number.MAX_SAFE_INTEGER);
});

test("Negative inventory slot is rejected", () => {
  const snapshot = createSnapshot([
    {
      slot: -1,
      typeId: "minecraft:diamond",
      amount: 3
    }
  ]);

  const summary = summarizePlayerInventory(snapshot);

  assert.equal(summary.items.length, 0);
  assert.equal(summary.partial, true);
});

test("Slot equal to scanned slot count is rejected", () => {
  const snapshot = createSnapshot([
    {
      slot: 2,
      typeId: "minecraft:diamond",
      amount: 3
    }
  ], {
    totalSlots: 2,
    scannedSlots: 2,
    occupiedSlots: 1,
    emptySlots: 1
  });

  const summary = summarizePlayerInventory(snapshot);

  assert.equal(summary.items.length, 0);
  assert.equal(summary.partial, true);
});

test("Empty item type ID is rejected", () => {
  const snapshot = createSnapshot([
    {
      slot: 0,
      typeId: "   ",
      amount: 3
    }
  ]);

  const summary = summarizePlayerInventory(snapshot);

  assert.equal(summary.items.length, 0);
  assert.equal(summary.partial, true);
});

test("Zero item amount is rejected", () => {
  const snapshot = createSnapshot([
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: 0
    }
  ]);

  const summary = summarizePlayerInventory(snapshot);

  assert.equal(summary.items.length, 0);
  assert.equal(summary.partial, true);
});

test("Maximum visible item limit is accepted", () => {
  const lines = formatInventorySummary(
    createSnapshot([]),
    128
  );

  assert.ok(Array.isArray(lines));
});

test("Visible item limit above maximum is rejected", () => {
  assert.throws(
    () => formatInventorySummary(
      createSnapshot([]),
      129
    ),
    RangeError
  );
});

test("Unsafe visible item limit is rejected", () => {
  assert.throws(
    () => formatInventorySummary(
      createSnapshot([]),
      Number.MAX_SAFE_INTEGER + 1
    ),
    RangeError
  );
});
