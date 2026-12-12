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
    items
  };
}

test("Groups stacks with the same item type", () => {
  const snapshot = createSnapshot([
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: 12
    },
    {
      slot: 1,
      typeId: "minecraft:diamond",
      amount: 8
    },
    {
      slot: 2,
      typeId: "minecraft:bread",
      amount: 5
    }
  ]);

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.uniqueItemTypes, 2);
  assert.equal(result.totalItems, 25);

  assert.deepEqual(result.items[0], {
    typeId: "minecraft:diamond",
    totalAmount: 20,
    stackCount: 2,
    slots: [0, 1]
  });
});

test("Sorts item types by total amount", () => {
  const snapshot = createSnapshot([
    {
      slot: 0,
      typeId: "minecraft:bread",
      amount: 5
    },
    {
      slot: 1,
      typeId: "minecraft:diamond",
      amount: 20
    },
    {
      slot: 2,
      typeId: "minecraft:iron_ingot",
      amount: 12
    }
  ]);

  const result = summarizePlayerInventory(snapshot);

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
    items: []
  });

  assert.equal(result.available, false);
  assert.equal(result.totalItems, 0);
  assert.deepEqual(result.items, []);
});

test("Preserves partial and truncated states", () => {
  const snapshot = {
    ...createSnapshot([]),
    partial: true,
    truncated: true
  };

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.partial, true);
  assert.equal(result.truncated, true);
});

test("Formats inventory summary", () => {
  const snapshot = createSnapshot([
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: 12
    },
    {
      slot: 1,
      typeId: "minecraft:diamond",
      amount: 8
    }
  ]);

  const lines = formatInventorySummary(snapshot);

  const output = lines.join("\n");

  assert.match(output, /Unique item types: 1/);
  assert.match(output, /Total items: 20/);
  assert.match(
    output,
    /minecraft:diamond x20 \(2 stacks\)/
  );
});

test("Limits visible item types", () => {
  const snapshot = createSnapshot([
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: 20
    },
    {
      slot: 1,
      typeId: "minecraft:iron_ingot",
      amount: 15
    },
    {
      slot: 2,
      typeId: "minecraft:bread",
      amount: 5
    }
  ]);

  const lines = formatInventorySummary(snapshot, 2);
  const output = lines.join("\n");

  assert.match(output, /minecraft:diamond/);
  assert.match(output, /minecraft:iron_ingot/);
  assert.match(output, /And 1 more item types/);
  assert.doesNotMatch(output, /minecraft:bread/);
});

test("Handles empty inventory", () => {
  const lines = formatInventorySummary(
    createSnapshot([])
  );

  assert.ok(lines.includes("Items: Empty"));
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
