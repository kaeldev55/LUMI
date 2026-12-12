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
    failedSlots: 0,
    items: []
  });

  assert.equal(result.available, false);
  assert.equal(result.totalItems, 0);
  assert.equal(result.failedSlots, 0);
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

  const output = formatInventorySummary(snapshot).join("\n");

  assert.match(output, /Unique item types: 1/);
  assert.match(output, /Total items: 20/);
  assert.match(output, /Failed slots: 0/);
  assert.match(output, /Scanned slots: 36\/36/);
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

  const output = formatInventorySummary(
    snapshot,
    2
  ).join("\n");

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

  assert.throws(
    () => formatInventorySummary(
      snapshot,
      Number.MAX_SAFE_INTEGER + 1
    ),
    RangeError
  );
});

test("Rejects unsafe item amounts", () => {
  const snapshot = createSnapshot([
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: Number.MAX_SAFE_INTEGER + 1
    }
  ]);

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.totalItems, 0);
  assert.equal(result.items.length, 0);
  assert.equal(result.partial, true);
});

test("Rejects item IDs that exceed the supported length", () => {
  const snapshot = createSnapshot([
    {
      slot: 0,
      typeId: `minecraft:${"a".repeat(200)}`,
      amount: 10
    }
  ]);

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.items.length, 0);
  assert.equal(result.partial, true);
});

test("Rejects item slots outside inventory bounds", () => {
  const snapshot = createSnapshot([
    {
      slot: 36,
      typeId: "minecraft:diamond",
      amount: 10
    }
  ]);

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.items.length, 0);
  assert.equal(result.partial, true);
});

test("Marks summary partial when snapshot metadata is invalid", () => {
  const snapshot = {
    ...createSnapshot([]),
    totalSlots: Number.MAX_SAFE_INTEGER + 1
  };

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.available, true);
  assert.equal(result.totalSlots, 0);
  assert.equal(result.partial, true);
});

test("Handles malformed item entries without throwing", () => {
  const snapshot = createSnapshot([
    null,
    "invalid-entry",
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: 5
    }
  ]);

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.totalItems, 5);
  assert.equal(result.items.length, 1);
  assert.equal(result.partial, true);
});

test("Preserves failed slot count", () => {
  const snapshot = {
    ...createSnapshot([
      {
        slot: 0,
        typeId: "minecraft:diamond",
        amount: 5
      }
    ]),
    scannedSlots: 36,
    occupiedSlots: 1,
    emptySlots: 34,
    failedSlots: 1,
    partial: true
  };

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.failedSlots, 1);
  assert.equal(result.partial, true);
});

test("Marks inconsistent slot accounting as partial", () => {
  const snapshot = {
    ...createSnapshot([]),
    scannedSlots: 36,
    occupiedSlots: 2,
    emptySlots: 33,
    failedSlots: 0
  };

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.partial, true);
});

test("Marks scanned slots exceeding total slots as partial", () => {
  const snapshot = {
    ...createSnapshot([]),
    totalSlots: 36,
    scannedSlots: 40,
    occupiedSlots: 0,
    emptySlots: 40,
    failedSlots: 0
  };

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.partial, true);
});

test("Marks inventory partial when failed slots exist", () => {
  const snapshot = {
    ...createSnapshot([]),
    scannedSlots: 36,
    occupiedSlots: 0,
    emptySlots: 35,
    failedSlots: 1
  };

  const result = summarizePlayerInventory(snapshot);

  assert.equal(result.failedSlots, 1);
  assert.equal(result.partial, true);
});
