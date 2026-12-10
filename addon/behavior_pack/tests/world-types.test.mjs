
import test from "node:test";
import assert from "node:assert/strict";

import {
  isValidWorldEnvironmentSnapshot
} from "../scripts/world/world-types.js";

const validSnapshot = {
  capturedAt: 1700000000000,
  environment: {
    dimensionId: "minecraft:overworld",
    timeOfDay: 6000,
    day: 12,
    biomeId: "minecraft:plains",
    weather: {
      isRaining: false,
      isThundering: false
    }
  }
};

test("Accepts a valid world environment snapshot", () => {
  assert.equal(
    isValidWorldEnvironmentSnapshot(validSnapshot),
    true
  );
});

test("Accepts a null biome identifier", () => {
  const snapshot = structuredClone(validSnapshot);
  snapshot.environment.biomeId = null;

  assert.equal(
    isValidWorldEnvironmentSnapshot(snapshot),
    true
  );
});

test("Rejects null and non-object values", () => {
  assert.equal(isValidWorldEnvironmentSnapshot(null), false);
  assert.equal(isValidWorldEnvironmentSnapshot(undefined), false);
  assert.equal(isValidWorldEnvironmentSnapshot("invalid"), false);
});

test("Rejects invalid capture timestamps", () => {
  for (const capturedAt of [-1, NaN, Infinity, "invalid"]) {
    const snapshot = {
      ...validSnapshot,
      capturedAt
    };

    assert.equal(
      isValidWorldEnvironmentSnapshot(snapshot),
      false
    );
  }
});

test("Rejects empty dimension identifiers", () => {
  const snapshot = structuredClone(validSnapshot);
  snapshot.environment.dimensionId = " ";

  assert.equal(
    isValidWorldEnvironmentSnapshot(snapshot),
    false
  );
});

test("Rejects time outside the Minecraft day range", () => {
  for (const timeOfDay of [-1, 24000, 30000, NaN]) {
    const snapshot = structuredClone(validSnapshot);
    snapshot.environment.timeOfDay = timeOfDay;

    assert.equal(
      isValidWorldEnvironmentSnapshot(snapshot),
      false
    );
  }
});

test("Rejects invalid day values", () => {
  for (const day of [-1, 1.5, NaN, Infinity]) {
    const snapshot = structuredClone(validSnapshot);
    snapshot.environment.day = day;

    assert.equal(
      isValidWorldEnvironmentSnapshot(snapshot),
      false
    );
  }
});

test("Rejects invalid biome identifiers", () => {
  const snapshot = structuredClone(validSnapshot);
  snapshot.environment.biomeId = "";

  assert.equal(
    isValidWorldEnvironmentSnapshot(snapshot),
    false
  );
});

test("Rejects invalid weather values", () => {
  const snapshot = structuredClone(validSnapshot);
  snapshot.environment.weather.isRaining = "false";

  assert.equal(
    isValidWorldEnvironmentSnapshot(snapshot),
    false
  );
});

test("Rejects missing weather information", () => {
  const snapshot = structuredClone(validSnapshot);
  delete snapshot.environment.weather;

  assert.equal(
    isValidWorldEnvironmentSnapshot(snapshot),
    false
  );
});
