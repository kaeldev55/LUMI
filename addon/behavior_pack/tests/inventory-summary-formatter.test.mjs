import test from "node:test";
import assert from "node:assert/strict";

import {
  summarizePlayerInventory,
  formatInventorySummary
} from "../scripts/interface/inventory-summary-formatter.js";

function createSnapshot(items = []) {
  return {
    available: true,
    partial: false,
    truncated: false,
    totalSlots: 36,
    scannedSlots: 36,
    occupiedSlots: items.length,
    emptySlots: 36 - items.length,
    failedSlots: 0,
    items
  };
}

test("Groups identical item types", () => {
  const result = summarizePlayerInventory(
    createSnapshot([
      { slot: 0, typeId: "minecraft:diamond", amount: 12 },
      { slot: 1, typeId: "minecraft:diamond", amount: 8 },
      { slot: 2, typeId: "minecraft:bread", amount: 5 }
    ])
  );

  assert.equal(result.uniqueItemTypes, 2);
  assert.equal(result.totalItems, 25);
  assert.equal(result.items[0].totalAmount, 20);
});

test("Sorts item types by total amount", () => {
  const result = summarizePlayerInventory(
    createSnapshot([
      { slot: 0, typeId: "minecraft:bread", amount: 5 },
      { slot: 1, typeId: "minecraft:diamond", amount: 20 },
      { slot: 2, typeId: "minecraft:iron_ingot", amount: 12 }
    ])
  );

  assert.deepEqual(
    result.items.map((item) => item.typeId),
    [
      "minecraft:diamond",
      "minecraft:iron_ingot",
      "minecraft:bread"
    ]
  );
});

test("Returns unavailable summary", () => {
  const result = summarizePlayerInventory({
    available: false,
    partial: false,
    truncated: false,
    totalSlots: 0,
    scannedSlots: 0,
    occupiedSlots: 0,
    emptySlots: 0,
    failedSlots: 0,
    items: []
  });

  assert.equal(result.available, false);
  assert.equal(result.totalItems, 0);
  assert.deepEqual(result.items, []);
});

test("Preserves partial state", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([]),
    partial: true
  });

  assert.equal(result.partial, true);
});

test("Detects valid truncated inventory", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([]),
    totalSlots: 40,
    scannedSlots: 36,
    emptySlots: 36,
    truncated: true,
    partial: true
  });

  assert.equal(result.truncated, true);
  assert.equal(result.partial, true);
});

test("Formats inventory counters", () => {
  const output = formatInventorySummary(
    createSnapshot([
      { slot: 0, typeId: "minecraft:diamond", amount: 20 }
    ])
  ).join("\n");

  assert.match(output, /Occupied slots: 1\/36/);
  assert.match(output, /Scanned slots: 36\/36/);
  assert.match(output, /Failed slots: 0/);
  assert.match(output, /Total items: 20/);
});

test("Limits visible item types", () => {
  const output = formatInventorySummary(
    createSnapshot([
      { slot: 0, typeId: "minecraft:diamond", amount: 20 },
      { slot: 1, typeId: "minecraft:iron_ingot", amount: 15 },
      { slot: 2, typeId: "minecraft:bread", amount: 5 }
    ]),
    2
  ).join("\n");

  assert.match(output, /minecraft:diamond/);
  assert.match(output, /minecraft:iron_ingot/);
  assert.match(output, /And 1 more item types/);
  assert.doesNotMatch(output, /minecraft:bread/);
});

test("Handles empty inventory", () => {
  const output = formatInventorySummary(
    createSnapshot([])
  );

  assert.ok(output.includes("Items: Empty"));
});

test("Rejects invalid display limits", () => {
  const snapshot = createSnapshot([]);

  assert.throws(
    () => formatInventorySummary(snapshot, -1),
    RangeError
  );

  assert.throws(
    () => formatInventorySummary(snapshot, 129),
    RangeError
  );
});

test("Rejects unsafe item amounts", () => {
  const result = summarizePlayerInventory(
    createSnapshot([
      {
        slot: 0,
        typeId: "minecraft:diamond",
        amount: Number.MAX_SAFE_INTEGER + 1
      }
    ])
  );

  assert.equal(result.totalItems, 0);
  assert.equal(result.partial, true);
});

test("Rejects invalid item IDs", () => {
  const result = summarizePlayerInventory(
    createSnapshot([
      {
        slot: 0,
        typeId: `minecraft:${"a".repeat(200)}`,
        amount: 10
      }
    ])
  );

  assert.equal(result.items.length, 0);
  assert.equal(result.partial, true);
});

test("Rejects slots outside inventory bounds", () => {
  const result = summarizePlayerInventory(
    createSnapshot([
      {
        slot: 36,
        typeId: "minecraft:diamond",
        amount: 10
      }
    ])
  );

  assert.equal(result.items.length, 0);
  assert.equal(result.partial, true);
});

test("Rejects invalid metadata", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([]),
    totalSlots: Number.MAX_SAFE_INTEGER + 1
  });

  assert.equal(result.partial, true);
});

test("Handles malformed entries", () => {
  const result = summarizePlayerInventory(
    createSnapshot([
      null,
      "invalid",
      {
        slot: 0,
        typeId: "minecraft:diamond",
        amount: 5
      }
    ])
  );

  assert.equal(result.totalItems, 5);
  assert.equal(result.partial, true);
});

test("Preserves failed slot count", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([
      { slot: 0, typeId: "minecraft:diamond", amount: 5 }
    ]),
    emptySlots: 34,
    failedSlots: 1,
    partial: true
  });

  assert.equal(result.failedSlots, 1);
  assert.equal(result.partial, true);
});

test("Detects inconsistent slot accounting", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([]),
    occupiedSlots: 2,
    emptySlots: 33
  });

  assert.equal(result.partial, true);
});

test("Detects scanned slots exceeding total slots", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([]),
    scannedSlots: 40,
    emptySlots: 40
  });

  assert.equal(result.partial, true);
});

test("Detects duplicate slot identities", () => {
  const result = summarizePlayerInventory(
    createSnapshot([
      { slot: 4, typeId: "minecraft:diamond", amount: 10 },
      { slot: 4, typeId: "minecraft:bread", amount: 5 }
    ])
  );

  assert.equal(result.items.length, 1);
  assert.equal(result.totalItems, 10);
  assert.equal(result.partial, true);
});

test("Detects item slots outside scanned range", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([
      { slot: 7, typeId: "minecraft:diamond", amount: 10 }
    ]),
    scannedSlots: 5,
    occupiedSlots: 1,
    emptySlots: 4
  });

  assert.equal(result.items.length, 0);
  assert.equal(result.partial, true);
});

test("Detects item count mismatch", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([]),
    occupiedSlots: 1,
    emptySlots: 35
  });

  assert.equal(result.partial, true);
});

test("Detects truncated flag mismatch", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([]),
    totalSlots: 40,
    scannedSlots: 36,
    emptySlots: 36,
    truncated: false
  });

  assert.equal(result.partial, true);
  assert.equal(result.truncated, true);
});

test("Detects false truncated flag when all slots were scanned", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([]),
    truncated: true
  });

  assert.equal(result.partial, true);
  assert.equal(result.truncated, false);
});

test("Marks failed slots as partial", () => {
  const result = summarizePlayerInventory({
    ...createSnapshot([]),
    emptySlots: 35,
    failedSlots: 1
  });

  assert.equal(result.partial, true);
});

test("Keeps valid entries when another slot is duplicated", () => {
  const result = summarizePlayerInventory(
    createSnapshot([
      { slot: 0, typeId: "minecraft:diamond", amount: 3 },
      { slot: 1, typeId: "minecraft:bread", amount: 4 },
      { slot: 1, typeId: "minecraft:coal", amount: 5 }
    ])
  );

  assert.equal(result.totalItems, 7);
  assert.equal(result.partial, true);
  assert.deepEqual(
    result.items.flatMap((item) => item.slots).sort(),
    [0, 1]
  );
});
