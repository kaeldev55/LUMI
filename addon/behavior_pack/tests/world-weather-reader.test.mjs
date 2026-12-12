import test from "node:test";
import assert from "node:assert/strict";

import {
  readWorldWeather
} from "../scripts/world/world-weather-reader.js";

function createSource(weather) {
  return {
    getWeather: () => weather
  };
}

test("Reads clear weather", () => {
  assert.deepEqual(
    readWorldWeather(createSource("Clear")),
    {
      success: true,
      snapshot: {
        type: "Clear",
        isRaining: false,
        isThundering: false
      }
    }
  );
});

test("Reads rain weather", () => {
  assert.deepEqual(
    readWorldWeather(createSource("Rain")),
    {
      success: true,
      snapshot: {
        type: "Rain",
        isRaining: true,
        isThundering: false
      }
    }
  );
});

test("Reads thunder weather", () => {
  assert.deepEqual(
    readWorldWeather(createSource("Thunder")),
    {
      success: true,
      snapshot: {
        type: "Thunder",
        isRaining: true,
        isThundering: true
      }
    }
  );
});

test("Rejects missing source", () => {
  assert.deepEqual(
    readWorldWeather(null),
    {
      success: false,
      error: "weather-source-unavailable"
    }
  );
});

test("Rejects missing weather method", () => {
  assert.deepEqual(
    readWorldWeather({}),
    {
      success: false,
      error: "weather-source-unavailable"
    }
  );
});

test("Rejects unknown weather values", () => {
  assert.deepEqual(
    readWorldWeather(createSource("Snow")),
    {
      success: false,
      error: "invalid-weather-data"
    }
  );
});

test("Rejects non-string weather values", () => {
  assert.deepEqual(
    readWorldWeather(createSource(123)),
    {
      success: false,
      error: "invalid-weather-data"
    }
  );
});

test("Handles source exceptions", () => {
  const source = {
    getWeather() {
      throw new Error("Weather unavailable");
    }
  };

  assert.deepEqual(
    readWorldWeather(source),
    {
      success: false,
      error: "weather-source-failed"
    }
  );
});

test("Handles throwing method getter", () => {
  const source = {
    get getWeather() {
      throw new Error("Getter failed");
    }
  };

  assert.deepEqual(
    readWorldWeather(source),
    {
      success: false,
      error: "weather-source-failed"
    }
  );
});

test("Creates independent snapshots", () => {
  const source = createSource("Rain");

  const first = readWorldWeather(source);
  const second = readWorldWeather(source);

  assert.equal(first.success, true);
  assert.equal(second.success, true);

  if (first.success && second.success) {
    assert.notEqual(
      first.snapshot,
      second.snapshot
    );
  }
});
