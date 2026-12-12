import test from "node:test";
import assert from "node:assert/strict";

import {
  readPlayerInventory,
  DEFAULT_MAX_INVENTORY_SLOTS
} from "../scripts/interface/player-inventory-reader.js";

function createPlayer(slots) {
  return {
    getComponent(id) {
      assert.equal(id, "minecraft:inventory");

      return {
        container: {
          size: slots.length,

          getItem(slot) {
            return slots[slot];
          }
        }
      };
    }
  };
}

test("Reads player inventory slots", () => {
  const player = createPlayer([
    {
      typeId: "minecraft:diamond",
      amount: 12
    },
    undefined,
    {
      typeId: "minecraft:bread",
      amount: 5
    }
  ]);

  const result = readPlayerInventory(player);

  assert.equal(result.available, true);
  assert.equal(result.totalSlots, 3);
  assert.equal(result.scannedSlots, 3);
  assert.equal(result.occupiedSlots, 2);
  assert.equal(result.emptySlots, 1);
  assert.equal(result.failedSlots, 0);

  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].typeId, "minecraft:diamond");
});

test("Returns unavailable for invalid player", () => {
  const result = readPlayerInventory(null);

  assert.equal(result.available, false);
  assert.equal(result.totalSlots, 0);
  assert.deepEqual(result.items, []);
});

test("Returns unavailable when inventory component is missing", () => {
  const result = readPlayerInventory({
    getComponent() {
      return undefined;
    }
  });

  assert.equal(result.available, false);
});

test("Returns unavailable when container is missing", () => {
  const result = readPlayerInventory({
    getComponent() {
      return {
        container: undefined
      };
    }
  });

  assert.equal(result.available, false);
});

test("Rejects invalid maximum slot limits", () => {
  const player = createPlayer([]);

  assert.throws(
    () => readPlayerInventory(player, 0),
    RangeError
  );

  assert.throws(
    () => readPlayerInventory(player, 513),
    RangeError
  );

  assert.throws(
    () => readPlayerInventory(player, 1.5),
    RangeError
  );
});

test("Detects invalid item stacks", () => {
  const player = createPlayer([
    {
      typeId: "",
      amount: 10
    },
    {
      typeId: "minecraft:diamond",
      amount: -1
    },
    {
      typeId: "minecraft:bread",
      amount: 3
    }
  ]);

  const result = readPlayerInventory(player);

  assert.equal(result.occupiedSlots, 1);
  assert.equal(result.failedSlots, 2);
  assert.equal(result.emptySlots, 0);
  assert.equal(result.partial, true);
});

test("Counts slots that throw during reading as failed", () => {
  const player = {
    getComponent() {
      return {
        container: {
          size: 3,

          getItem(slot) {
            if (slot === 1) {
              throw new Error("Read failed");
            }

            if (slot === 0) {
              return {
                typeId: "minecraft:diamond",
                amount: 1
              };
            }

            return undefined;
          }
        }
      };
    }
  };

  const result = readPlayerInventory(player);

  assert.equal(result.scannedSlots, 3);
  assert.equal(result.occupiedSlots, 1);
  assert.equal(result.emptySlots, 1);
  assert.equal(result.failedSlots, 1);
  assert.equal(result.partial, true);
});

test("Marks inventory as truncated when scan limit is reached", () => {
  const player = createPlayer(
    Array.from({ length: 10 }, () => undefined)
  );

  const result = readPlayerInventory(player, 5);

  assert.equal(result.totalSlots, 10);
  assert.equal(result.scannedSlots, 5);
  assert.equal(result.truncated, true);
  assert.equal(result.partial, true);
});

test("Uses the default inventory scan limit", () => {
  assert.equal(DEFAULT_MAX_INVENTORY_SLOTS, 128);

  const player = createPlayer(
    Array.from({ length: 140 }, () => undefined)
  );

  const result = readPlayerInventory(player);

  assert.equal(result.scannedSlots, 128);
  assert.equal(result.truncated, true);
});

test("Maintains slot accounting invariant", () => {
  const player = createPlayer([
    {
      typeId: "minecraft:diamond",
      amount: 3
    },
    undefined,
    {
      typeId: "",
      amount: 0
    },
    {
      typeId: "minecraft:bread",
      amount: 5
    }
  ]);

  const result = readPlayerInventory(player);

  assert.equal(
    result.scannedSlots,
    result.occupiedSlots +
      result.emptySlots +
      result.failedSlots
  );

  assert.equal(result.scannedSlots, 4);
  assert.equal(result.occupiedSlots, 2);
  assert.equal(result.emptySlots, 1);
  assert.equal(result.failedSlots, 1);
});
