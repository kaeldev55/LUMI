import test from "node:test";
import assert from "node:assert/strict";

import {
  summarizePlayerInventory
} from "../scripts/interface/inventory-summary-formatter.js";

function createSnapshot(items) {
  return {
    available: true,
    partial: false,
    truncated: false,
    totalSlots: 8,
    scannedSlots: 8,
    occupiedSlots: items.length,
    emptySlots: 8 - items.length,
    failedSlots: 0,
    items
  };
}

const inventoryItems = [
  { slot: 0, typeId: "minecraft:diamond", amount: 5 },
  { slot: 1, typeId: "minecraft:iron_ingot", amount: 10 },
  { slot: 2, typeId: "minecraft:diamond", amount: 7 },
  { slot: 3, typeId: "minecraft:bread", amount: 4 }
];

test("Repeated summaries produce identical output", () => {
  const snapshot = createSnapshot(inventoryItems);

  const first = summarizePlayerInventory(snapshot);
  const second = summarizePlayerInventory(snapshot);

  assert.deepEqual(first, second);
});

test("Source item order does not change grouped summary totals", () => {
  const forward = summarizePlayerInventory(
    createSnapshot([...inventoryItems])
  );

  const reversed = summarizePlayerInventory(
    createSnapshot([...inventoryItems].reverse())
  );

  const normalize = (summary) =>
    summary.items.map((item) => ({
      typeId: item.typeId,
      totalAmount: item.totalAmount,
      stackCount: item.stackCount
    }));

  assert.deepEqual(
    normalize(forward),
    normalize(reversed)
  );
});

test("Summary sorts by total amount descending", () => {
  const summary = summarizePlayerInventory(
    createSnapshot(inventoryItems)
  );

  const amounts = summary.items.map(
    (item) => item.totalAmount
  );

  assert.deepEqual(amounts, [12, 10, 4]);
});

test("Equal totals use item type ID as tie breaker", () => {
  const snapshot = createSnapshot([
    { slot: 0, typeId: "minecraft:stone", amount: 5 },
    { slot: 1, typeId: "minecraft:apple", amount: 5 },
    { slot: 2, typeId: "minecraft:bread", amount: 5 }
  ]);

  const summary = summarizePlayerInventory(snapshot);

  assert.deepEqual(
    summary.items.map((item) => item.typeId),
    [
      "minecraft:apple",
      "minecraft:bread",
      "minecraft:stone"
    ]
  );
});

test("Grouping produces consistent stack counts and slot identities", () => {
  const summary = summarizePlayerInventory(
    createSnapshot(inventoryItems)
  );

  const diamond = summary.items.find(
    (item) => item.typeId === "minecraft:diamond"
  );

  assert.ok(diamond);
  assert.equal(diamond.totalAmount, 12);
  assert.equal(diamond.stackCount, 2);
  assert.deepEqual(diamond.slots, [0, 2]);
});
