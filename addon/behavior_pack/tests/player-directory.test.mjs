import test from "node:test";
import assert from "node:assert/strict";

import {
  PlayerDirectory
} from "../scripts/player/player-directory.js";

test("Player directory reads player identity", () => {
  const directory = new PlayerDirectory(
    () => [
      { id: "player-001", name: "Steve" },
      { id: "player-002", name: "Alex" }
    ],
    () => 1000
  );

  const result = directory.read();

  assert.equal(result.success, true);

  assert.deepEqual(result.snapshot, {
    capturedAt: 1000,
    playerCount: 2,
    players: [
      { id: "player-001", name: "Steve" },
      { id: "player-002", name: "Alex" }
    ]
  });
});

test("Player directory supports an empty world player list", () => {
  const directory = new PlayerDirectory(
    () => [],
    () => 2000
  );

  const result = directory.read();

  assert.equal(result.success, true);
  assert.equal(result.snapshot.playerCount, 0);
  assert.deepEqual(result.snapshot.players, []);
});

test("Player directory removes duplicate player IDs", () => {
  const directory = new PlayerDirectory(
    () => [
      { id: "player-001", name: "Steve" },
      { id: "player-001", name: "Steve Duplicate" },
      { id: "player-002", name: "Alex" }
    ],
    () => 3000
  );

  const result = directory.read();

  assert.equal(result.success, true);
  assert.equal(result.snapshot.playerCount, 2);
  assert.equal(result.snapshot.players[0].name, "Steve");
});

test("Player directory handles source errors safely", () => {
  const directory = new PlayerDirectory(() => {
    throw new Error("Internal runtime error");
  });

  assert.deepEqual(directory.read(), {
    success: false,
    error: "player-source-failed"
  });
});

test("Player directory rejects malformed identity data", () => {
  const directory = new PlayerDirectory(
    () => [
      { id: "player-001", name: "Steve" },
      { id: "", name: "Invalid" }
    ]
  );

  assert.deepEqual(directory.read(), {
    success: false,
    error: "invalid-player-data"
  });
});

test("Player directory rejects oversized identity fields", () => {
  const directory = new PlayerDirectory(
    () => [
      {
        id: "x".repeat(129),
        name: "Steve"
      }
    ]
  );

  assert.deepEqual(directory.read(), {
    success: false,
    error: "invalid-player-data"
  });
});

test("Player directory rejects invalid timestamps", () => {
  const directory = new PlayerDirectory(
    () => [{ id: "player-001", name: "Steve" }],
    () => Number.NaN
  );

  assert.deepEqual(directory.read(), {
    success: false,
    error: "invalid-player-data"
  });
});

test("Player directory does not expose internal player storage", () => {
  const sourcePlayers = [
    { id: "player-001", name: "Steve" }
  ];

  const directory = new PlayerDirectory(
    () => sourcePlayers,
    () => 4000
  );

  const firstResult = directory.read();

  assert.equal(firstResult.success, true);

  firstResult.snapshot.players[0].name = "Changed";

  const secondResult = directory.read();

  assert.equal(secondResult.success, true);
  assert.equal(secondResult.snapshot.players[0].name, "Steve");
});
