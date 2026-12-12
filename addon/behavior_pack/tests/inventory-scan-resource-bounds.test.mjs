import test from "node:test";
import assert from "node:assert/strict";

import {
  readPlayerInventory,
  DEFAULT_MAX_INVENTORY_SLOTS
} from "../scripts/interface/player-inventory-reader.js";

function createPlayer(size, onRead = () => undefined) {
  let readCount = 0;

  return {
    get readCount() {
      return readCount;
    },

    getComponent(id) {
      if (id !== "minecraft:inventory") {
        return undefined;
      }

      return {
        container: {
          size,

          getItem(slot) {
            readCount++;
            return onRead(slot);
          }
        }
      };
    }
  };
}

test("Default scan never exceeds configured slot limit", () => {
  const player = createPlayer(1000);

  const snapshot = readPlayerInventory(player);

  assert.equal(
    snapshot.scannedSlots,
    DEFAULT_MAX_INVENTORY_SLOTS
  );

  assert.equal(
    player.readCount,
    DEFAULT_MAX_INVENTORY_SLOTS
  );

  assert.equal(snapshot.truncated, true);
  assert.equal(snapshot.partial, true);
});

test("Custom scan limit bounds inventory reads", () => {
  const player = createPlayer(100);

  const snapshot = readPlayerInventory(player, 16);

  assert.equal(snapshot.scannedSlots, 16);
  assert.equal(player.readCount, 16);
  assert.equal(snapshot.totalSlots, 100);
  assert.equal(snapshot.truncated, true);
});

test("Small inventory is scanned completely", () => {
  const player = createPlayer(9);

  const snapshot = readPlayerInventory(player, 16);

  assert.equal(snapshot.scannedSlots, 9);
  assert.equal(player.readCount, 9);
  assert.equal(snapshot.truncated, false);
});

test("Zero-sized inventory performs no slot reads", () => {
  const player = createPlayer(0);

  const snapshot = readPlayerInventory(player);

  assert.equal(snapshot.available, true);
  assert.equal(snapshot.scannedSlots, 0);
  assert.equal(player.readCount, 0);
  assert.equal(snapshot.truncated, false);
});

test("Maximum supported scan limit is accepted", () => {
  const player = createPlayer(600);

  const snapshot = readPlayerInventory(player, 512);

  assert.equal(snapshot.scannedSlots, 512);
  assert.equal(player.readCount, 512);
  assert.equal(snapshot.truncated, true);
});

test("Scan limit above maximum is rejected", () => {
  const player = createPlayer(10);

  assert.throws(
    () => readPlayerInventory(player, 513),
    RangeError
  );

  assert.equal(player.readCount, 0);
});

test("Unsafe scan limit is rejected", () => {
  const player = createPlayer(10);

  assert.throws(
    () => readPlayerInventory(
      player,
      Number.MAX_SAFE_INTEGER + 1
    ),
    RangeError
  );

  assert.equal(player.readCount, 0);
});

test("Failed slot reads remain within scan limit", () => {
  const player = createPlayer(200, () => {
    throw new Error("Slot unavailable");
  });

  const snapshot = readPlayerInventory(player, 20);

  assert.equal(snapshot.scannedSlots, 20);
  assert.equal(snapshot.failedSlots, 20);
  assert.equal(snapshot.emptySlots, 0);
  assert.equal(snapshot.occupiedSlots, 0);
  assert.equal(player.readCount, 20);
  assert.equal(snapshot.partial, true);
});
