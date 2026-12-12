import test from "node:test";
import assert from "node:assert/strict";

import {
  summarizePlayerInventory
} from "../scripts/interface/inventory-summary-formatter.js";

function createSnapshot() {
  return {
    available: true,
    partial: false,
    truncated: false,
    totalSlots: 4,
    scannedSlots: 4,
    occupiedSlots: 2,
    emptySlots: 2,
    failedSlots: 0,
    items: [
      {
        slot: 0,
        typeId: "minecraft:diamond",
        amount: 5
      },
      {
        slot: 2,
        typeId: "minecraft:iron_ingot",
        amount: 10
      }
    ]
  };
}

test("Summary generation does not mutate source snapshot", () => {
  const snapshot = createSnapshot();
  const original = structuredClone(snapshot);

  summarizePlayerInventory(snapshot);

  assert.deepEqual(snapshot, original);
});

test("Summary output is independent from source item data", () => {
  const snapshot = createSnapshot();
  const summary = summarizePlayerInventory(snapshot);

  summary.items[0].totalAmount = 999;
  summary.items[0].slots.push(99);

  assert.equal(snapshot.items[0].amount, 5);
  assert.equal(snapshot.items[1].amount, 10);
  assert.equal(snapshot.items[0].slot, 0);
});

test("Repeated summaries produce independent results", () => {
  const snapshot = createSnapshot();

  const first = summarizePlayerInventory(snapshot);
  const second = summarizePlayerInventory(snapshot);

  first.items[0].totalAmount = 500;
  first.items[0].slots.push(99);

  assert.notEqual(
    first.items[0].totalAmount,
    second.items[0].totalAmount
  );

  assert.equal(second.items[0].slots.includes(99), false);
});

test("Summary output arrays are independent", () => {
  const snapshot = createSnapshot();

  const first = summarizePlayerInventory(snapshot);
  const second = summarizePlayerInventory(snapshot);

  first.items.push({
    typeId: "minecraft:gold_ingot",
    totalAmount: 3,
    stackCount: 1,
    slots: [3]
  });

  assert.equal(first.items.length, 3);
  assert.equal(second.items.length, 2);
});

test("Summary slot arrays are independent", () => {
  const snapshot = createSnapshot();

  const first = summarizePlayerInventory(snapshot);
  const second = summarizePlayerInventory(snapshot);

  first.items[0].slots.push(3);

  assert.equal(first.items[0].slots.length, 2);
  assert.equal(second.items[0].slots.length, 1);
});
