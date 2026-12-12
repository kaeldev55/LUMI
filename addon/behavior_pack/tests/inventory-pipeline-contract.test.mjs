import test from "node:test";
import assert from "node:assert/strict";

import {
  readPlayerInventory
} from "../scripts/interface/player-inventory-reader.js";

import {
  summarizePlayerInventory,
  formatInventorySummary
} from "../scripts/interface/inventory-summary-formatter.js";

function createPlayer(slots, options = {}) {
  return {
    getComponent() {
      if (options.unavailable) {
        return undefined;
      }

      return {
        container: {
          size: slots.length,

          getItem(slot) {
            if (options.failedSlots?.includes(slot)) {
              throw new Error("Inventory slot read failed");
            }

            return slots[slot];
          }
        }
      };
    }
  };
}

test("Reader output produces a complete formatter summary", () => {
  const player = createPlayer([
    { typeId: "minecraft:diamond", amount: 12 },
    undefined,
    { typeId: "minecraft:bread", amount: 5 }
  ]);

  const snapshot = readPlayerInventory(player);
  const summary = summarizePlayerInventory(snapshot);

  assert.equal(snapshot.available, true);
  assert.equal(summary.available, true);
  assert.equal(summary.partial, false);
  assert.equal(summary.truncated, false);
  assert.equal(summary.occupiedSlots, 2);
  assert.equal(summary.emptySlots, 1);
  assert.equal(summary.totalItems, 17);
  assert.equal(summary.uniqueItemTypes, 2);
});

test("Reader output preserves empty inventory", () => {
  const player = createPlayer([
    undefined,
    undefined,
    undefined
  ]);

  const snapshot = readPlayerInventory(player);
  const summary = summarizePlayerInventory(snapshot);
  const output = formatInventorySummary(snapshot);

  assert.equal(summary.available, true);
  assert.equal(summary.partial, false);
  assert.equal(summary.occupiedSlots, 0);
  assert.equal(summary.emptySlots, 3);
  assert.equal(summary.totalItems, 0);
  assert.ok(output.includes("Items: Empty"));
});

test("Reader output preserves failed slot information", () => {
  const player = createPlayer([
    { typeId: "minecraft:diamond", amount: 3 },
    undefined,
    undefined
  ], {
    failedSlots: [1]
  });

  const snapshot = readPlayerInventory(player);
  const summary = summarizePlayerInventory(snapshot);

  assert.equal(snapshot.failedSlots, 1);
  assert.equal(summary.failedSlots, 1);
  assert.equal(summary.partial, true);
  assert.equal(summary.totalItems, 3);
});

test("Reader output preserves truncation information", () => {
  const player = createPlayer([
    { typeId: "minecraft:diamond", amount: 4 },
    undefined,
    undefined,
    undefined
  ]);

  const snapshot = readPlayerInventory(player, 2);
  const summary = summarizePlayerInventory(snapshot);

  assert.equal(snapshot.totalSlots, 4);
  assert.equal(snapshot.scannedSlots, 2);
  assert.equal(snapshot.truncated, true);

  assert.equal(summary.truncated, true);
  assert.equal(summary.partial, true);
  assert.equal(summary.totalItems, 4);
});

test("Unavailable reader output stays unavailable in formatter", () => {
  const player = createPlayer([], {
    unavailable: true
  });

  const snapshot = readPlayerInventory(player);
  const summary = summarizePlayerInventory(snapshot);
  const output = formatInventorySummary(snapshot);

  assert.equal(snapshot.available, false);
  assert.equal(summary.available, false);
  assert.equal(summary.totalItems, 0);
  assert.deepEqual(output, [
    "INVENTORY",
    "Status: Unavailable"
  ]);
});

test("Reader and formatter preserve slot accounting", () => {
  const player = createPlayer([
    { typeId: "minecraft:diamond", amount: 2 },
    undefined,
    { typeId: "", amount: 0 },
    { typeId: "minecraft:bread", amount: 4 }
  ]);

  const snapshot = readPlayerInventory(player);
  const summary = summarizePlayerInventory(snapshot);

  assert.equal(
    snapshot.scannedSlots,
    snapshot.occupiedSlots +
      snapshot.emptySlots +
      snapshot.failedSlots
  );

  assert.equal(
    summary.scannedSlots,
    summary.occupiedSlots +
      summary.emptySlots +
      summary.failedSlots
  );

  assert.equal(summary.partial, true);
  assert.equal(summary.totalItems, 6);
});

test("Formatted output reflects partial inventory status", () => {
  const player = createPlayer([
    { typeId: "minecraft:diamond", amount: 8 },
    undefined
  ], {
    failedSlots: [1]
  });

  const snapshot = readPlayerInventory(player);
  const output = formatInventorySummary(snapshot).join("\n");

  assert.match(output, /Failed slots: 1/);
  assert.match(output, /Inventory status: Partially available/);
});
