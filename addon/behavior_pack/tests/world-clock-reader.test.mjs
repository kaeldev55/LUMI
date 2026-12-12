import test from "node:test";
import assert from "node:assert/strict";

import {
  readWorldClock
} from "../scripts/world/world-clock-reader.js";

test("Reads valid world clock data", () => {
  const result = readWorldClock({
    getTimeOfDay: () => 6000,
    getDay: () => 12
  });

  assert.deepEqual(result, {
    success: true,
    snapshot: {
      timeOfDay: 6000,
      day: 12
    }
  });
});

test("Supports midnight time", () => {
  const result = readWorldClock({
    getTimeOfDay: () => 0,
    getDay: () => 0
  });

  assert.equal(result.success, true);
});

test("Rejects missing source", () => {
  assert.deepEqual(readWorldClock(null), {
    success: false,
    error: "clock-source-unavailable"
  });
});

test("Rejects missing clock methods", () => {
  assert.deepEqual(readWorldClock({}), {
    success: false,
    error: "clock-source-unavailable"
  });
});

test("Rejects invalid time", () => {
  const result = readWorldClock({
    getTimeOfDay: () => 24000,
    getDay: () => 1
  });

  assert.deepEqual(result, {
    success: false,
    error: "invalid-clock-data"
  });
});

test("Rejects invalid day", () => {
  const result = readWorldClock({
    getTimeOfDay: () => 6000,
    getDay: () => -1
  });

  assert.deepEqual(result, {
    success: false,
    error: "invalid-clock-data"
  });
});

test("Handles source exceptions", () => {
  const result = readWorldClock({
    getTimeOfDay() {
      throw new Error("Clock unavailable");
    },
    getDay: () => 1
  });

  assert.deepEqual(result, {
    success: false,
    error: "clock-source-failed"
  });
});

test("Handles throwing property getters", () => {
  const source = {
    get getTimeOfDay() {
      throw new Error("Getter failed");
    }
  };

  assert.deepEqual(readWorldClock(source), {
    success: false,
    error: "clock-source-failed"
  });
});

test("Creates independent snapshots", () => {
  const source = {
    getTimeOfDay: () => 6000,
    getDay: () => 10
  };

  const first = readWorldClock(source);
  const second = readWorldClock(source);

  assert.equal(first.success, true);
  assert.equal(second.success, true);

  if (first.success && second.success) {
    assert.notEqual(first.snapshot, second.snapshot);
  }
});
