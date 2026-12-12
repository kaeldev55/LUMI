
import test from "node:test";
import assert from "node:assert/strict";

import {
  WorldEnvironmentSession
} from "../scripts/world/world-environment-session.js";

import {
  WorldEnvironmentQuery
} from "../scripts/world/world-environment-query.js";

function createWorld() {
  return {
    getTimeOfDay: () => 6000,
    getDay: () => 20
  };
}

function createPlayer() {
  return {
    dimension: {
      id: "minecraft:overworld",
      getBiome: () => ({
        id: "minecraft:plains"
      }),
      getWeather: () => "Clear"
    },
    location: {
      x: 10,
      y: 64,
      z: 20
    }
  };
}

function createQuery(maxAgeMs = 30000) {
  const session = new WorldEnvironmentSession();

  const query = new WorldEnvironmentQuery(
    session,
    maxAgeMs
  );

  return {
    session,
    query
  };
}

test("Returns empty when no snapshot exists", () => {
  const { query } = createQuery();

  const result = query.read(1000);

  assert.equal(result.status, "empty");
  assert.equal(result.snapshot, null);
});

test("Returns fresh snapshot within age limit", () => {
  const { session, query } = createQuery(30000);

  session.capture(
    createWorld(),
    () => createPlayer(),
    1000
  );

  const result = query.read(2000);

  assert.equal(result.status, "fresh");

  if (result.status === "fresh") {
    assert.equal(result.ageMs, 1000);
    assert.equal(result.snapshot.runtimeVerified, false);
  }
});

test("Returns stale snapshot after age limit", () => {
  const { session, query } = createQuery(1000);

  session.capture(
    createWorld(),
    () => createPlayer(),
    1000
  );

  const result = query.read(2500);

  assert.equal(result.status, "stale");

  if (result.status === "stale") {
    assert.equal(result.ageMs, 1500);
  }
});

test("Accepts snapshot exactly at age boundary", () => {
  const { session, query } = createQuery(1000);

  session.capture(
    createWorld(),
    () => createPlayer(),
    1000
  );

  assert.equal(query.read(2000).status, "fresh");
});

test("Rejects invalid current time", () => {
  const { query } = createQuery();

  assert.equal(query.read(-1).status, "invalid-clock");
  assert.equal(query.read(Number.NaN).status, "invalid-clock");
  assert.equal(query.read(Infinity).status, "invalid-clock");
});

test("Rejects future snapshots", () => {
  const { session, query } = createQuery();

  session.capture(
    createWorld(),
    () => createPlayer(),
    5000
  );

  assert.equal(query.read(4000).status, "invalid-clock");
});

test("Returns an isolated snapshot", () => {
  const { session, query } = createQuery();

  session.capture(
    createWorld(),
    () => createPlayer(),
    1000
  );

  const result = query.read(2000);

  assert.equal(result.status, "fresh");

  if (result.status === "fresh") {
    result.snapshot.capturedAt = 9999;
  }

  assert.equal(session.getLatest()?.capturedAt, 1000);
});

test("Rejects invalid maximum age", () => {
  const session = new WorldEnvironmentSession();

  assert.throws(
    () => new WorldEnvironmentQuery(session, -1)
  );

  assert.throws(
    () => new WorldEnvironmentQuery(session, 1.5)
  );
});
