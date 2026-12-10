
import test from "node:test";
import assert from "node:assert/strict";

import {
  PlayerDirectory
} from "../scripts/player/player-directory.js";

import {
  PlayerSnapshotService
} from "../scripts/player/player-snapshot.js";

import {
  PlayerVitalsService
} from "../scripts/player/player-vitals.js";

import {
  PlayerInventoryService
} from "../scripts/player/player-inventory.js";

const capturedAt = 1700000000000;

const playerIdentities = [
  { id: "player-001", name: "Steve" },
  { id: "player-002", name: "Alex" }
];

const playerSnapshots = [
  {
    ...playerIdentities[0],
    location: { x: 10, y: 64, z: -20 },
    dimension: { id: "minecraft:overworld" }
  },
  {
    ...playerIdentities[1],
    location: { x: 5, y: 70, z: 12 },
    dimension: { id: "minecraft:nether" }
  }
];

const playerVitals = [
  {
    ...playerIdentities[0],
    health: { current: 20, maximum: 20 },
    hunger: { current: 18, maximum: 20 },
    experience: { level: 10, progress: 0.5 }
  },
  {
    ...playerIdentities[1],
    health: { current: 16, maximum: 20 },
    hunger: { current: 20, maximum: 20 },
    experience: { level: 5, progress: 0.25 }
  }
];

const playerInventories = [
  {
    ...playerIdentities[0],
    inventorySize: 36,
    items: [
      {
        slot: 0,
        typeId: "minecraft:diamond_sword",
        amount: 1,
        nameTag: null
      }
    ]
  },
  {
    ...playerIdentities[1],
    inventorySize: 36,
    items: [
      {
        slot: 1,
        typeId: "minecraft:bread",
        amount: 16,
        nameTag: null
      }
    ]
  }
];

function createServices(data = {}) {
  const identities = data.identities ?? playerIdentities;
  const snapshots = data.snapshots ?? playerSnapshots;
  const vitals = data.vitals ?? playerVitals;
  const inventories = data.inventories ?? playerInventories;

  return {
    directory: new PlayerDirectory(
      () => identities,
      () => capturedAt
    ),

    snapshot: new PlayerSnapshotService(
      () => snapshots,
      () => capturedAt
    ),

    vitals: new PlayerVitalsService(
      () => vitals,
      () => capturedAt
    ),

    inventory: new PlayerInventoryService(
      () => inventories,
      () => capturedAt
    )
  };
}

test("All player data services return successful snapshots", () => {
  const services = createServices();

  assert.equal(services.directory.read().success, true);
  assert.equal(services.snapshot.read().success, true);
  assert.equal(services.vitals.read().success, true);
  assert.equal(services.inventory.read().success, true);
});

test("All player data services report the same player count", () => {
  const services = createServices();

  const results = [
    services.directory.read(),
    services.snapshot.read(),
    services.vitals.read(),
    services.inventory.read()
  ];

  for (const result of results) {
    assert.equal(result.success, true);
    assert.equal(result.snapshot.playerCount, 2);
  }
});

test("All player data services preserve consistent player identities", () => {
  const services = createServices();

  const directory = services.directory.read();
  const snapshot = services.snapshot.read();
  const vitals = services.vitals.read();
  const inventory = services.inventory.read();

  assert.equal(directory.success, true);
  assert.equal(snapshot.success, true);
  assert.equal(vitals.success, true);
  assert.equal(inventory.success, true);

  const expectedIds = ["player-001", "player-002"];

  assert.deepEqual(
    directory.snapshot.players.map(player => player.id),
    expectedIds
  );

  assert.deepEqual(
    snapshot.snapshot.players.map(player => player.id),
    expectedIds
  );

  assert.deepEqual(
    vitals.snapshot.players.map(player => player.id),
    expectedIds
  );

  assert.deepEqual(
    inventory.snapshot.players.map(player => player.id),
    expectedIds
  );
});

test("All player data services use the expected capture timestamp", () => {
  const services = createServices();

  const results = [
    services.directory.read(),
    services.snapshot.read(),
    services.vitals.read(),
    services.inventory.read()
  ];

  for (const result of results) {
    assert.equal(result.success, true);
    assert.equal(result.snapshot.capturedAt, capturedAt);
  }
});

test("All player data services support an empty player list", () => {
  const empty = {
    identities: [],
    snapshots: [],
    vitals: [],
    inventories: []
  };

  const services = createServices(empty);

  const results = [
    services.directory.read(),
    services.snapshot.read(),
    services.vitals.read(),
    services.inventory.read()
  ];

  for (const result of results) {
    assert.equal(result.success, true);
    assert.equal(result.snapshot.playerCount, 0);
    assert.deepEqual(result.snapshot.players, []);
  }
});

test("Player identity names remain consistent across services", () => {
  const services = createServices();

  const results = [
    services.directory.read(),
    services.snapshot.read(),
    services.vitals.read(),
    services.inventory.read()
  ];

  for (const result of results) {
    assert.equal(result.success, true);

    assert.deepEqual(
      result.snapshot.players.map(player => player.name),
      ["Steve", "Alex"]
    );
  }
});

test("Player data services reject invalid data independently", () => {
  const services = createServices({
    identities: [
      { id: "", name: "Invalid" }
    ]
  });

  const directoryResult = services.directory.read();

  assert.deepEqual(directoryResult, {
    success: false,
    error: "invalid-player-data"
  });

  assert.equal(services.snapshot.read().success, true);
  assert.equal(services.vitals.read().success, true);
  assert.equal(services.inventory.read().success, true);
});

test("Player data services handle unavailable sources safely", () => {
  const failingServices = {
    directory: new PlayerDirectory(() => {
      throw new Error("Identity source unavailable");
    }),

    snapshot: new PlayerSnapshotService(() => {
      throw new Error("Snapshot source unavailable");
    }),

    vitals: new PlayerVitalsService(() => {
      throw new Error("Vitals source unavailable");
    }),

    inventory: new PlayerInventoryService(() => {
      throw new Error("Inventory source unavailable");
    })
  };

  assert.equal(
    failingServices.directory.read().error,
    "player-source-failed"
  );

  assert.equal(
    failingServices.snapshot.read().error,
    "player-source-failed"
  );

  assert.equal(
    failingServices.vitals.read().error,
    "player-source-failed"
  );

  assert.equal(
    failingServices.inventory.read().error,
    "player-source-failed"
  );
});

test("Inventory item counts remain independent per player", () => {
  const services = createServices();

  const result = services.inventory.read();

  assert.equal(result.success, true);

  assert.deepEqual(
    result.snapshot.players.map(player => player.itemCount),
    [1, 1]
  );
});

test("Player data snapshots do not share mutable player arrays", () => {
  const services = createServices();

  const directory = services.directory.read();
  const snapshot = services.snapshot.read();

  assert.equal(directory.success, true);
  assert.equal(snapshot.success, true);

  directory.snapshot.players[0].name = "Changed";

  assert.equal(
    snapshot.snapshot.players[0].name,
    "Steve"
  );
});
  
