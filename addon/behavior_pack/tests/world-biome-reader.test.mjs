import test from "node:test";
import assert from "node:assert/strict";

import {
  readWorldBiome
} from "../scripts/world/world-biome-reader.js";

function createSource(
  biomeId = "minecraft:plains"
) {
  return {
    location: {
      x: 10,
      y: 64,
      z: 20
    },
    dimension: {
      getBiome(location) {
        assert.deepEqual(location, {
          x: 10,
          y: 64,
          z: 20
        });

        return {
          id: biomeId
        };
      }
    }
  };
}

test("Reads a valid biome", () => {
  assert.deepEqual(
    readWorldBiome(createSource()),
    {
      success: true,
      snapshot: {
        biomeId: "minecraft:plains"
      }
    }
  );
});

test("Reads different biome identifiers", () => {
  const result = readWorldBiome(
    createSource("minecraft:desert")
  );

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(
      result.snapshot.biomeId,
      "minecraft:desert"
    );
  }
});

test("Rejects missing source", () => {
  assert.deepEqual(
    readWorldBiome(null),
    {
      success: false,
      error: "biome-source-unavailable"
    }
  );
});

test("Rejects missing dimension", () => {
  assert.deepEqual(
    readWorldBiome({
      location: {
        x: 0,
        y: 64,
        z: 0
      }
    }),
    {
      success: false,
      error: "biome-source-unavailable"
    }
  );
});

test("Rejects missing biome method", () => {
  assert.deepEqual(
    readWorldBiome({
      location: {
        x: 0,
        y: 64,
        z: 0
      },
      dimension: {}
    }),
    {
      success: false,
      error: "biome-source-unavailable"
    }
  );
});

test("Rejects missing location", () => {
  assert.deepEqual(
    readWorldBiome({
      dimension: {
        getBiome: () => ({
          id: "minecraft:plains"
        })
      }
    }),
    {
      success: false,
      error: "invalid-biome-data"
    }
  );
});

test("Rejects non-finite coordinates", () => {
  const source = createSource();

  source.location.x = Number.NaN;

  assert.deepEqual(
    readWorldBiome(source),
    {
      success: false,
      error: "invalid-biome-data"
    }
  );
});

test("Rejects invalid biome identifier", () => {
  assert.deepEqual(
    readWorldBiome(createSource(" ")),
    {
      success: false,
      error: "invalid-biome-data"
    }
  );
});

test("Rejects missing biome identifier", () => {
  const source = createSource();

  source.dimension.getBiome = () => ({});

  assert.deepEqual(
    readWorldBiome(source),
    {
      success: false,
      error: "invalid-biome-data"
    }
  );
});

test("Handles unloaded chunk or API errors", () => {
  const source = createSource();

  source.dimension.getBiome = () => {
    throw new Error("Chunk is not loaded");
  };

  assert.deepEqual(
    readWorldBiome(source),
    {
      success: false,
      error: "biome-source-failed"
    }
  );
});

test("Handles throwing location getter", () => {
  const source = {
    get location() {
      throw new Error("Location unavailable");
    },
    dimension: {
      getBiome: () => ({
        id: "minecraft:plains"
      })
    }
  };

  assert.deepEqual(
    readWorldBiome(source),
    {
      success: false,
      error: "biome-source-failed"
    }
  );
});

test("Creates independent snapshots", () => {
  const source = createSource();

  const first = readWorldBiome(source);
  const second = readWorldBiome(source);

  assert.equal(first.success, true);
  assert.equal(second.success, true);

  if (first.success && second.success) {
    assert.notEqual(
      first.snapshot,
      second.snapshot
    );
  }
});
