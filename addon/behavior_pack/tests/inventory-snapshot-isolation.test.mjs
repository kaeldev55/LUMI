import test from "node:test";
import assert from "node:assert/strict";

import {
  readPlayerInventory
} from "../scripts/interface/player-inventory-reader.js";

function createPlayer(item) {
  return {
    getComponent() {
      return {
        container: {
          size: 2,

          getItem(slot) {
            return slot === 0 ? item : undefined;
          }
        }
      };
    }
  };
}

test("Snapshot does not change when source item changes", () => {
  const sourceItem = {
    typeId: "minecraft:diamond",
    amount: 10
  };

  const snapshot = readPlayerInventory(
    createPlayer(sourceItem)
  );

  sourceItem.amount = 2;
  sourceItem.typeId = "minecraft:stone";

  assert.equal(snapshot.items[0].typeId, "minecraft:diamond");
  assert.equal(snapshot.items[0].amount, 10);
});

test("Snapshot item mutation does not change source item", () => {
  const sourceItem = {
    typeId: "minecraft:diamond",
    amount: 10
  };

  const snapshot = readPlayerInventory(
    createPlayer(sourceItem)
  );

  snapshot.items[0].amount = 99;
  snapshot.items[0].typeId = "minecraft:gold_ingot";

  assert.equal(sourceItem.typeId, "minecraft:diamond");
  assert.equal(sourceItem.amount, 10);
});

test("Repeated reads produce independent snapshots", () => {
  const sourceItem = {
    typeId: "minecraft:diamond",
    amount: 10
  };

  const player = createPlayer(sourceItem);

  const first = readPlayerInventory(player);
  const second = readPlayerInventory(player);

  first.items[0].amount = 50;

  assert.equal(second.items[0].amount, 10);
});

test("Snapshot arrays are independent between reads", () => {
  const player = createPlayer({
    typeId: "minecraft:diamond",
    amount: 5
  });

  const first = readPlayerInventory(player);
  const second = readPlayerInventory(player);

  first.items.push({
    slot: 1,
    typeId: "minecraft:bread",
    amount: 3
  });

  assert.equal(first.items.length, 2);
  assert.equal(second.items.length, 1);
});

test("Snapshot preserves the original slot identity", () => {
  const player = {
    getComponent() {
      return {
        container: {
          size: 3,

          getItem(slot) {
            if (slot === 2) {
              return {
                typeId: "minecraft:diamond",
                amount: 4
              };
            }

            return undefined;
          }
        }
      };
    }
  };

  const snapshot = readPlayerInventory(player);

  assert.equal(snapshot.items.length, 1);
  assert.equal(snapshot.items[0].slot, 2);
  assert.equal(snapshot.occupiedSlots, 1);
  assert.equal(snapshot.emptySlots, 2);
});
