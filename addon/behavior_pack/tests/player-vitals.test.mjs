
import test from "node:test";
import assert from "node:assert/strict";

import {
  PlayerVitalsService
} from "../scripts/player/player-vitals.js";

const samplePlayers = [
  {
    id: "player-001",
    name: "Steve",
    health: {
      current: 16,
      maximum: 20
    },
    hunger: {
      current: 18,
      maximum: 20
    },
    experience: {
      level: 12,
      progress: 0.5
    }
  }
];

test("Vitals snapshot reads health, hunger, and experience", () => {
  const service = new PlayerVitalsService(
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
        health: {
          current: 16,
          maximum: 20,
          percentage: 80
        },
        hunger: {
          current: 18,
          maximum: 20,
          percentage: 90
        },
        experience: {
          level: 12,
          progress: 0.5
        }
      }
    ]
  });
});

test("Vitals snapshot supports an empty player list", () => {
  const service = new PlayerVitalsService(
    () => [],
    () => 2000
  );

  const result = service.read();

  assert.equal(result.success, true);
  assert.equal(result.snapshot.playerCount, 0);
  assert.deepEqual(result.snapshot.players, []);
});

test("Vitals snapshot removes duplicate player IDs", () => {
  const service = new PlayerVitalsService(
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
  assert.equal(result.snapshot.playerCount, 1);
  assert.equal(result.snapshot.players[0].name, "Steve");
});

test("Vitals snapshot rejects negative health", () => {
  const service = new PlayerVitalsService(
    () => [{
      ...samplePlayers[0],
      health: {
        current: -1,
        maximum: 20
      }
    }]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-vitals"
  });
});

test("Vitals snapshot rejects health above maximum", () => {
  const service = new PlayerVitalsService(
    () => [{
      ...samplePlayers[0],
      health: {
        current: 25,
        maximum: 20
      }
    }]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-vitals"
  });
});

test("Vitals snapshot rejects invalid hunger values", () => {
  const service = new PlayerVitalsService(
    () => [{
      ...samplePlayers[0],
      hunger: {
        current: 21,
        maximum: 20
      }
    }]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-vitals"
  });
});

test("Vitals snapshot rejects invalid experience progress", () => {
  const service = new PlayerVitalsService(
    () => [{
      ...samplePlayers[0],
      experience: {
        level: 5,
        progress: 1.5
      }
    }]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-vitals"
  });
});

test("Vitals snapshot rejects invalid player identity", () => {
  const service = new PlayerVitalsService(
    () => [{
      ...samplePlayers[0],
      id: ""
    }]
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-vitals"
  });
});

test("Vitals snapshot handles source errors safely", () => {
  const service = new PlayerVitalsService(() => {
    throw new Error("Runtime error");
  });

  assert.deepEqual(service.read(), {
    success: false,
    error: "player-source-failed"
  });
});

test("Vitals snapshot rejects invalid timestamps", () => {
  const service = new PlayerVitalsService(
    () => samplePlayers,
    () => Number.NaN
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-player-vitals"
  });
});

test("Vitals snapshot does not mutate source data", () => {
  const source = structuredClone(samplePlayers);

  const service = new PlayerVitalsService(
    () => source,
    () => 4000
  );

  const first = service.read();

  assert.equal(first.success, true);

  first.snapshot.players[0].health.current = 0;

  const second = service.read();

  assert.equal(second.success, true);
  assert.equal(second.snapshot.players[0].health.current, 16);
  assert.equal(source[0].health.current, 16);
});
