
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
  assert.equal(result.failedSlots, 0);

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
  const result = readPlayerInventory(
    createPlayer({})
  );

  assert.equal(result.available, true);
  assert.equal(result.occupiedSlots, 0);
  assert.equal(result.emptySlots, 36);
  assert.equal(result.failedSlots, 0);
  assert.deepEqual(result.items, []);
});

test("Handles a missing inventory component", () => {
  const result = readPlayerInventory({
    getComponent() {
      return undefined;
    }
  });

  assert.equal(result.available, false);
  assert.equal(result.totalSlots, 0);
  assert.equal(result.failedSlots, 0);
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
  assert.equal(result.failedSlots, 2);

  assert.deepEqual(result.items, [
    {
      slot: 2,
      typeId: "minecraft:iron_ingot",
      amount: 4
    }
  ]);
});

test("Handles container access errors", () => {
  const result = readPlayerInventory({
    getComponent() {
      throw new Error("Inventory unavailable");
    }
  });

  assert.equal(result.available, false);
  assert.deepEqual(result.items, []);
});

test("Counts individual slot read errors", () => {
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
  assert.equal(result.scannedSlots, 2);
  assert.equal(result.occupiedSlots, 1);
  assert.equal(result.emptySlots, 0);
  assert.equal(result.failedSlots, 1);
});

test("Applies the inventory scan safety limit", () => {
  const result = readPlayerInventory(
    createPlayer({}, 200),
    36
  );

  assert.equal(result.available, true);
  assert.equal(result.truncated, true);
  assert.equal(result.partial, true);
  assert.equal(result.totalSlots, 200);
  assert.equal(result.scannedSlots, 36);
  assert.equal(result.failedSlots, 0);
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

  assert.throws(
    () => readPlayerInventory(
      player,
      Number.MAX_SAFE_INTEGER + 1
    ),
    RangeError
  );
});

test("Maintains slot accounting consistency", () => {
  const player = {
    getComponent() {
      return {
        container: {
          size: 5,
          getItem(slot) {
            if (slot === 0) {
              return {
                typeId: "minecraft:diamond",
                amount: 2
              };
            }

            if (slot === 1) {
              return null;
            }

            if (slot === 2) {
              throw new Error("Slot read failed");
            }

            if (slot === 3) {
              return "invalid";
            }

            return undefined;
          }
        }
      };
    }
  };

  const result = readPlayerInventory(player);

  assert.equal(
    result.scannedSlots,
    result.occupiedSlots +
    result.emptySlots +
    result.failedSlots
  );

  assert.equal(result.scannedSlots, 5);
  assert.equal(result.occupiedSlots, 1);
  assert.equal(result.emptySlots, 2);
  assert.equal(result.failedSlots, 2);
});
