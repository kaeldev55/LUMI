import test from "node:test";
import assert from "node:assert/strict";

import {
  PlayerSnapshotService
} from "../scripts/player/player-snapshot.js";

const samplePlayers = [
  {
    id: "player-001",
    name: "Steve",
    location: { x: 10, y: 64, z: -20 },
    dimension: { id: "minecraft:overworld" }
  },
  {
    id: "player-002",
    name: "Alex",
    location: { x: 5.5, y: 70, z: 12 },
    dimension: { id: "minecraft:nether" }
  }
];

test("Snapshot reads player identity, position, and dimension", () => {
  const service = new PlayerSnapshotService(
    () => samplePlayers,
    () => 1000
  );

  const result = service.read();

  assert.equal(result.success, true);

  assert.deepEqual(result.snapshot, {
    capturedAt: 1000,
    playerCount: 2,
    players: [
      {
        id: "player-001",
        name: "Steve",
        position: { x: 10, y: 64, z: -20 },
        dimensionId: "minecraft:overworld"
      },
      {
        id: "player-002",
        name: "Alex",
        position: { x: 5.5, y: 70, z: 12 },
        dimensionId: "minecraft:nether"
      }
    ]
  });
});

test("Snapshot supports an empty player list", () => {
  const service = new PlayerSnapshotService(
    () => [],
    () => 2000
  );

  const result = service.read();

  assert.equal(result.success, true);
  assert.equal(result.snapshot.playerCount, 0);
  assert.deepEqual(result.snapshot.players, []);
});

test("Snapshot removes duplicate player IDs", () => {
  const service = new PlayerSnapshotService(
    () => [
      ...samplePlayers,
      {
        ...samplePlayers[0],
        name: "Duplicate"
      }
    ],
    () => 3000
  );

  const result = service.read();

  assert.equal(result.success, true);
  assert.equal(result.snapshot.playerCount, 2);
  assert.equal(result.snapshot.players[0].name, "Steve");
});

test("Snapshot rejects non-finite coordinates", () => {
  const service = new PlayerSnapshotService(
    () => [
      {
        ...samplePlayers[0],
        location: { x: Number.NaN, y: 64, z: 0 }
      }
    ]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-data"
  });
});

test("Snapshot rejects missing dimension data", () => {
  const service = new PlayerSnapshotService(
    () => [
      {
        ...samplePlayers[0],
        dimension: undefined
      }
    ]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-data"
  });
});

test("Snapshot rejects invalid identity fields", () => {
  const service = new PlayerSnapshotService(
    () => [
      {
        ...samplePlayers[0],
        id: "",
        name: "Steve"
      }
    ]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-data"
  });
});

test("Snapshot handles source errors safely", () => {
  const service = new PlayerSnapshotService(() => {
    throw new Error("Runtime error");
  });

  assert.deepEqual(service.read(), {
    success: false,
    error: "player-source-failed"
  });
});

test("Snapshot rejects invalid timestamps", () => {
  const service = new PlayerSnapshotService(
    () => samplePlayers,
    () => Number.NaN
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-data"
  });
});

test("Snapshot data does not mutate source data", () => {
  const source = structuredClone(samplePlayers);

  const service = new PlayerSnapshotService(
    () => source,
    () => 4000
  );

  const first = service.read();

  assert.equal(first.success, true);

  first.snapshot.players[0].position.x = 999;

  const second = service.read();

  assert.equal(second.success, true);
  assert.equal(second.snapshot.players[0].position.x, 10);
  assert.equal(source[0].location.x, 10);
});
