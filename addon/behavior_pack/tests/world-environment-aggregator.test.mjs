import test from "node:test";
import assert from "node:assert/strict";

import {
  aggregateWorldEnvironment
} from "../scripts/world/world-environment-aggregator.js";

function createSources() {
  return {
    clock: {
      getTimeOfDay: () => 6000,
      getDay: () => 12
    },
    dimension: {
      dimension: {
        id: "minecraft:overworld"
      }
    },
    biome: {
      location: {
        x: 10,
        y: 64,
        z: 20
      },
      dimension: {
        getBiome: () => ({
          id: "minecraft:plains"
        })
      }
    },
    weather: {
      getWeather: () => "Clear"
    }
  };
}

test("Aggregates all world environment readers", () => {
  const result = aggregateWorldEnvironment(
    createSources(),
    1000
  );

  assert.equal(result.success, true);

  if (!result.success) {
    return;
  }

  const snapshot = result.snapshot;

  assert.equal(snapshot.capturedAt, 1000);
  assert.equal(snapshot.runtimeVerified, false);

  assert.equal(snapshot.clock.status, "available");
  assert.equal(snapshot.dimension.status, "available");
  assert.equal(snapshot.biome.status, "available");
  assert.equal(snapshot.weather.status, "experimental");
});

test("Preserves clock data when other sources fail", () => {
  const sources = createSources();

  sources.dimension = null;
  sources.biome = null;
  sources.weather = null;

  const result = aggregateWorldEnvironment(
    sources,
    2000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.clock.status, "available");
    assert.equal(result.snapshot.dimension.status, "unavailable");
    assert.equal(result.snapshot.biome.status, "unavailable");
    assert.equal(result.snapshot.weather.status, "unavailable");
  }
});

test("Preserves dimension data when clock fails", () => {
  const sources = createSources();

  sources.clock = null;

  const result = aggregateWorldEnvironment(
    sources,
    2000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.clock.status, "unavailable");
    assert.equal(result.snapshot.dimension.status, "available");
  }
});

test("Marks weather as experimental", () => {
  const result = aggregateWorldEnvironment(
    createSources(),
    3000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(
      result.snapshot.weather.status,
      "experimental"
    );
  }
});

test("Does not claim runtime verification", () => {
  const result = aggregateWorldEnvironment(
    createSources(),
    3000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(
      result.snapshot.runtimeVerified,
      false
    );
  }
});

test("Rejects null source container", () => {
  assert.deepEqual(
    aggregateWorldEnvironment(null, 1000),
    {
      success: false,
      error: "invalid-source-container"
    }
  );
});

test("Rejects array source container", () => {
  assert.deepEqual(
    aggregateWorldEnvironment([], 1000),
    {
      success: false,
      error: "invalid-source-container"
    }
  );
});

test("Rejects invalid capture timestamp", () => {
  assert.deepEqual(
    aggregateWorldEnvironment(createSources(), -1),
    {
      success: false,
      error: "invalid-capture-time"
    }
  );
});

test("Rejects non-finite capture timestamp", () => {
  assert.deepEqual(
    aggregateWorldEnvironment(
      createSources(),
      Number.NaN
    ),
    {
      success: false,
      error: "invalid-capture-time"
    }
  );
});

test("Supports an empty source container", () => {
  const result = aggregateWorldEnvironment(
    {},
    4000
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.clock.status, "unavailable");
    assert.equal(result.snapshot.dimension.status, "unavailable");
    assert.equal(result.snapshot.biome.status, "unavailable");
    assert.equal(result.snapshot.weather.status, "unavailable");
  }
});

test("Creates independent aggregate snapshots", () => {
  const sources = createSources();

  const first = aggregateWorldEnvironment(sources, 5000);
  const second = aggregateWorldEnvironment(sources, 6000);

  assert.equal(first.success, true);
  assert.equal(second.success, true);

  if (first.success && second.success) {
    assert.notEqual(first.snapshot, second.snapshot);
    assert.notEqual(
      first.snapshot.clock,
      second.snapshot.clock
    );
  }
});
