import test from "node:test";
import assert from "node:assert/strict";

import {
  readPlayerInventory
} from "../scripts/interface/player-inventory-reader.js";

function createPlayer(items, size = 36) {
  return {
    getComponent(id) {
      if (id !== "minecraft:inventory") {
        return undefined;
      }

      return {
        container: {
          size,
          getItem(slot) {
            return items[slot];
          }
        }
      };
    }
  };
}

test("Reads inventory items and slot information", () => {
  const player = createPlayer({
    0: {
      typeId: "minecraft:diamond",
      amount: 12
    },
    1: {
      typeId: "minecraft:iron_ingot",
      amount: 32
    }
  });

  const result = readPlayerInventory(player);

  assert.equal(result.available, true);
  assert.equal(result.partial, false);
  assert.equal(result.totalSlots, 36);
  assert.equal(result.scannedSlots, 36);
  assert.equal(result.occupiedSlots, 2);
  assert.equal(result.emptySlots, 34);

  assert.deepEqual(result.items, [
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: 12
    },
    {
      slot: 1,
      typeId: "minecraft:iron_ingot",
      amount: 32
    }
  ]);
});

test("Handles an empty inventory", () => {
  const player = createPlayer({});

  const result = readPlayerInventory(player);

  assert.equal(result.available, true);
  assert.equal(result.occupiedSlots, 0);
  assert.equal(result.emptySlots, 36);
  assert.deepEqual(result.items, []);
});

test("Handles a missing inventory component", () => {
  const player = {
    getComponent() {
      return undefined;
    }
  };

  const result = readPlayerInventory(player);

  assert.equal(result.available, false);
  assert.equal(result.totalSlots, 0);
  assert.deepEqual(result.items, []);
});

test("Handles a missing player", () => {
  const result = readPlayerInventory(null);

  assert.equal(result.available, false);
  assert.deepEqual(result.items, []);
});

test("Handles a player without getComponent", () => {
  const result = readPlayerInventory({});

  assert.equal(result.available, false);
});

test("Rejects invalid item stacks safely", () => {
  const player = createPlayer({
    0: {
      typeId: "",
      amount: 5
    },
    1: {
      typeId: "minecraft:diamond",
      amount: 0
    },
    2: {
      typeId: "minecraft:iron_ingot",
      amount: 4
    }
  }, 3);

  const result = readPlayerInventory(player);

  assert.equal(result.available, true);
  assert.equal(result.partial, true);
  assert.equal(result.occupiedSlots, 1);

  assert.deepEqual(result.items, [
    {
      slot: 2,
      typeId: "minecraft:iron_ingot",
      amount: 4
    }
  ]);
});

test("Handles container access errors", () => {
  const player = {
    getComponent() {
      throw new Error("Inventory unavailable");
    }
  };

  const result = readPlayerInventory(player);

  assert.equal(result.available, false);
  assert.deepEqual(result.items, []);
});

test("Handles individual slot read errors", () => {
  const player = {
    getComponent() {
      return {
        container: {
          size: 2,
          getItem(slot) {
            if (slot === 0) {
              throw new Error("Slot unavailable");
            }

            return {
              typeId: "minecraft:apple",
              amount: 3
            };
          }
        }
      };
    }
  };

  const result = readPlayerInventory(player);

  assert.equal(result.available, true);
  assert.equal(result.partial, true);
  assert.equal(result.scannedSlots, 1);
  assert.equal(result.occupiedSlots, 1);
});

test("Applies the inventory scan safety limit", () => {
  const player = createPlayer({}, 200);

  const result = readPlayerInventory(player, 36);

  assert.equal(result.available, true);
  assert.equal(result.truncated, true);
  assert.equal(result.partial, true);
  assert.equal(result.totalSlots, 200);
  assert.equal(result.scannedSlots, 36);
});

test("Rejects invalid scan limits", () => {
  const player = createPlayer({});

  assert.throws(
    () => readPlayerInventory(player, 0),
    RangeError
  );

  assert.throws(
    () => readPlayerInventory(player, 513),
    RangeError
  );
});
