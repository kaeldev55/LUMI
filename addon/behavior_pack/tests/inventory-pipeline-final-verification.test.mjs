import test from "node:test";
import assert from "node:assert/strict";

import {
  readPlayerInventory
} from "../scripts/interface/player-inventory-reader.js";

import {
  summarizePlayerInventory,
  formatInventorySummary
} from "../scripts/interface/inventory-summary-formatter.js";

function createPlayer(size, readItem) {
  return {
    getComponent(id) {
      if (id !== "minecraft:inventory") {
        return undefined;
      }

      return {
        container: {
          size,
          getItem: readItem
        }
      };
    }
  };
}

test("Complete inventory passes through the entire pipeline", () => {
  const player = createPlayer(4, (slot) => {
    const items = {
      0: {
        typeId: "minecraft:diamond",
        amount: 5
      },
      2: {
        typeId: "minecraft:iron_ingot",
        amount: 8
      }
    };

    return items[slot];
  });

  const snapshot = readPlayerInventory(player);
  const summary = summarizePlayerInventory(snapshot);
  const output = formatInventorySummary(snapshot);

  assert.equal(snapshot.available, true);
  assert.equal(snapshot.occupiedSlots, 2);
  assert.equal(snapshot.emptySlots, 2);
  assert.equal(snapshot.failedSlots, 0);

  assert.equal(summary.available, true);
  assert.equal(summary.partial, false);
  assert.equal(summary.uniqueItemTypes, 2);
  assert.equal(summary.totalItems, 13);

  assert.ok(output.includes("Inventory status: Available"));
  assert.ok(output.some((line) => line.includes("minecraft:diamond x5")));
  assert.ok(output.some((line) => line.includes("minecraft:iron_ingot x8")));
});

test("Empty inventory remains distinct from unavailable inventory", () => {
  const player = createPlayer(5, () => undefined);

  const snapshot = readPlayerInventory(player);
  const summary = summarizePlayerInventory(snapshot);
  const output = formatInventorySummary(snapshot);

  assert.equal(snapshot.available, true);
  assert.equal(summary.available, true);
  assert.equal(summary.totalItems, 0);
  assert.equal(summary.emptySlots, 5);

  assert.ok(output.includes("Items: Empty"));
  assert.ok(!output.includes("Status: Unavailable"));
});

test("Failed slot reads remain visible through the pipeline", () => {
  const player = createPlayer(3, (slot) => {
    if (slot === 1) {
      throw new Error("Slot read failed");
    }

    if (slot === 0) {
      return {
        typeId: "minecraft:diamond",
        amount: 3
      };
    }

    return undefined;
  });

  const snapshot = readPlayerInventory(player);
  const summary = summarizePlayerInventory(snapshot);
  const output = formatInventorySummary(snapshot);

  assert.equal(snapshot.occupiedSlots, 1);
  assert.equal(snapshot.emptySlots, 1);
  assert.equal(snapshot.failedSlots, 1);

  assert.equal(summary.partial, true);
  assert.equal(summary.failedSlots, 1);

  assert.ok(output.includes("Failed slots: 1"));
  assert.ok(output.includes("Inventory status: Partially available"));
});

test("Truncated inventory preserves scan boundaries", () => {
  const player = createPlayer(140, (slot) => {
    if (slot === 0) {
      return {
        typeId: "minecraft:diamond",
        amount: 10
      };
    }

    return undefined;
  });

  const snapshot = readPlayerInventory(player);
  const summary = summarizePlayerInventory(snapshot);
  const output = formatInventorySummary(snapshot);

  assert.equal(snapshot.totalSlots, 140);
  assert.equal(snapshot.scannedSlots, 128);
  assert.equal(snapshot.truncated, true);

  assert.equal(summary.truncated, true);
  assert.equal(summary.partial, true);

  assert.ok(
    output.includes("Inventory scan reached its safety limit.")
  );
});

test("Malformed item stacks never become valid summary entries", () => {
  const player = createPlayer(2, (slot) => {
    if (slot === 0) {
      return {
        typeId: "",
        amount: 10
      };
    }

    return {
      typeId: "minecraft:diamond",
      amount: 2
    };
  });

  const snapshot = readPlayerInventory(player);
  const summary = summarizePlayerInventory(snapshot);

  assert.equal(snapshot.failedSlots, 1);
  assert.equal(snapshot.occupiedSlots, 1);

  assert.equal(summary.partial, true);
  assert.equal(summary.uniqueItemTypes, 1);
  assert.equal(summary.totalItems, 2);

  assert.equal(
    summary.items[0].typeId,
    "minecraft:diamond"
  );
});

test("Pipeline output remains independent between repeated reads", () => {
  const player = createPlayer(2, (slot) => {
    if (slot === 0) {
      return {
        typeId: "minecraft:diamond",
        amount: 4
      };
    }

    return undefined;
  });

  const firstSnapshot = readPlayerInventory(player);
  const secondSnapshot = readPlayerInventory(player);

  const firstSummary = summarizePlayerInventory(firstSnapshot);
  const secondSummary = summarizePlayerInventory(secondSnapshot);

  firstSummary.items[0].totalAmount = 999;

  assert.equal(secondSummary.items[0].totalAmount, 4);
  assert.equal(firstSnapshot.items[0].amount, 4);
  assert.equal(secondSnapshot.items[0].amount, 4);
});
