
import test from "node:test";
import assert from "node:assert/strict";

import {
  PlayerInventoryService
} from "../scripts/player/player-inventory.js";

const samplePlayers = [
  {
    id: "player-001",
    name: "Steve",
    inventorySize: 36,
    items: [
      {
        slot: 0,
        typeId: "minecraft:diamond_sword",
        amount: 1,
        nameTag: "Blade"
      },
      {
        slot: 1,
        typeId: "minecraft:bread",
        amount: 16,
        nameTag: null
      },
      {
        slot: 5,
        typeId: "minecraft:diamond",
        amount: 32,
        nameTag: null
      }
    ]
  }
];

test("Inventory snapshot reads player inventory data", () => {
  const service = new PlayerInventoryService(
    () => samplePlayers,
    () => 1000
  );

  const result = service.read();

  assert.equal(result.success, true);

  assert.deepEqual(result.snapshot, {
    capturedAt: 1000,
    playerCount: 1,
    players: [
      {
        id: "player-001",
        name: "Steve",
        inventorySize: 36,
        itemCount: 3,
        items: [
          {
            slot: 0,
            typeId: "minecraft:diamond_sword",
            amount: 1,
            nameTag: "Blade"
          },
          {
            slot: 1,
            typeId: "minecraft:bread",
            amount: 16,
            nameTag: null
          },
          {
            slot: 5,
            typeId: "minecraft:diamond",
            amount: 32,
            nameTag: null
          }
        ]
      }
    ]
  });
});

test("Inventory snapshot supports an empty player list", () => {
  const service = new PlayerInventoryService(
    () => [],
    () => 2000
  );

  const result = service.read();

  assert.equal(result.success, true);
  assert.equal(result.snapshot.playerCount, 0);
  assert.deepEqual(result.snapshot.players, []);
});

test("Inventory snapshot supports an empty inventory", () => {
  const service = new PlayerInventoryService(
    () => [{
      id: "player-001",
      name: "Steve",
      inventorySize: 36,
      items: []
    }],
    () => 3000
  );

  const result = service.read();

  assert.equal(result.success, true);
  assert.equal(result.snapshot.players[0].itemCount, 0);
  assert.deepEqual(result.snapshot.players[0].items, []);
});

test("Inventory snapshot removes duplicate player IDs", () => {
  const service = new PlayerInventoryService(
    () => [
      ...samplePlayers,
      {
        ...samplePlayers[0],
        name: "Duplicate"
      }
    ],
    () => 4000
  );

  const result = service.read();

  assert.equal(result.success, true);
  assert.equal(result.snapshot.playerCount, 1);
  assert.equal(result.snapshot.players[0].name, "Steve");
});

test("Inventory snapshot rejects invalid inventory size", () => {
  const service = new PlayerInventoryService(
    () => [{
      id: "player-001",
      name: "Steve",
      inventorySize: 0,
      items: []
    }]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-inventory"
  });
});

test("Inventory snapshot rejects item slots outside inventory size", () => {
  const service = new PlayerInventoryService(
    () => [{
      id: "player-001",
      name: "Steve",
      inventorySize: 36,
      items: [{
        slot: 36,
        typeId: "minecraft:diamond",
        amount: 1,
        nameTag: null
      }]
    }]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-inventory"
  });
});

test("Inventory snapshot rejects duplicate item slots", () => {
  const service = new PlayerInventoryService(
    () => [{
      id: "player-001",
      name: "Steve",
      inventorySize: 36,
      items: [
        {
          slot: 0,
          typeId: "minecraft:diamond",
          amount: 1,
          nameTag: null
        },
        {
          slot: 0,
          typeId: "minecraft:gold_ingot",
          amount: 2,
          nameTag: null
        }
      ]
    }]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-inventory"
  });
});

test("Inventory snapshot rejects invalid item amounts", () => {
  const service = new PlayerInventoryService(
    () => [{
      id: "player-001",
      name: "Steve",
      inventorySize: 36,
      items: [{
        slot: 0,
        typeId: "minecraft:diamond",
        amount: 0,
        nameTag: null
      }]
    }]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-inventory"
  });
});

test("Inventory snapshot rejects missing item identifiers", () => {
  const service = new PlayerInventoryService(
    () => [{
      id: "player-001",
      name: "Steve",
      inventorySize: 36,
      items: [{
        slot: 0,
        typeId: "",
        amount: 1,
        nameTag: null
      }]
    }]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-inventory"
  });
});

test("Inventory snapshot handles source errors safely", () => {
  const service = new PlayerInventoryService(() => {
    throw new Error("Runtime error");
  });

  assert.deepEqual(service.read(), {
    success: false,
    error: "player-source-failed"
  });
});

test("Inventory snapshot rejects invalid timestamps", () => {
  const service = new PlayerInventoryService(
    () => samplePlayers,
    () => Number.NaN
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-inventory"
  });
});

test("Inventory snapshot does not mutate source data", () => {
  const source = structuredClone(samplePlayers);

  const service = new PlayerInventoryService(
    () => source,
    () => 5000
  );

  const first = service.read();

  assert.equal(first.success, true);

  first.snapshot.players[0].items[0].amount = 99;

  const second = service.read();

  assert.equal(second.success, true);
  assert.equal(second.snapshot.players[0].items[0].amount, 1);
  assert.equal(source[0].items[0].amount, 1);
});
