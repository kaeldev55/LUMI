import test from "node:test";
import assert from "node:assert/strict";

import {
  WorldEnvironmentService
} from "../scripts/world/world-environment.js";

const validEnvironment = {
  dimensionId: "minecraft:overworld",
  timeOfDay: 6000,
  day: 12,
  biomeId: "minecraft:plains",
  weather: {
    isRaining: false,
    isThundering: false
  }
};

test("Creates a valid world environment snapshot", () => {
  const service = new WorldEnvironmentService(
    () => validEnvironment,
    () => 1700000000000
  );

  const result = service.read();

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.capturedAt, 1700000000000);
    assert.equal(
      result.snapshot.environment.dimensionId,
      "minecraft:overworld"
    );
    assert.equal(result.snapshot.environment.timeOfDay, 6000);
    assert.equal(result.snapshot.environment.day, 12);
  }
});

test("Preserves a null biome identifier", () => {
  const service = new WorldEnvironmentService(
    () => ({
      ...validEnvironment,
      biomeId: null
    }),
    () => 100
  );

  const result = service.read();

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.snapshot.environment.biomeId, null);
  }
});

test("Returns an error when the source throws", () => {
  const service = new WorldEnvironmentService(() => {
    throw new Error("Source unavailable");
  });

  assert.deepEqual(service.read(), {
    success: false,
    error: "world-source-failed"
  });
});

test("Rejects invalid environment data", () => {
  const service = new WorldEnvironmentService(
    () => ({
      ...validEnvironment,
      timeOfDay: 24000
    })
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-world-data"
  });
});

test("Rejects an invalid timestamp", () => {
  const service = new WorldEnvironmentService(
    () => validEnvironment,
    () => -1
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-world-data"
  });
});

test("Returns an error when the clock throws", () => {
  const service = new WorldEnvironmentService(
    () => validEnvironment,
    () => {
      throw new Error("Clock unavailable");
    }
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "world-source-failed"
  });
});

test("Snapshot data does not share the weather object", () => {
  const service = new WorldEnvironmentService(
    () => validEnvironment,
    () => 100
  );

  const result = service.read();

  assert.equal(result.success, true);

  if (result.success) {
    assert.notEqual(
      result.snapshot.environment.weather,
      validEnvironment.weather
    );
  }
});

test("Does not modify the original environment", () => {
  const original = structuredClone(validEnvironment);

  const service = new WorldEnvironmentService(
    () => original,
    () => 100
  );

  service.read();

  assert.deepEqual(original, validEnvironment);
});

test("Handles a throwing environment getter", () => {
  const environment = {
    ...validEnvironment,

    get dimensionId() {
      throw new Error("Dimension getter failed");
    }
  };

  const service = new WorldEnvironmentService(
    () => environment,
    () => 100
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "world-source-failed"
  });
});

test("Handles a throwing weather getter", () => {
  const environment = {
    ...validEnvironment,

    get weather() {
      throw new Error("Weather getter failed");
    }
  };

  const service = new WorldEnvironmentService(
    () => environment,
    () => 100
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "world-source-failed"
  });
});

test("Rejects a null environment source result", () => {
  const service = new WorldEnvironmentService(
    () => null
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-world-data"
  });
});

test("Rejects an undefined environment source result", () => {
  const service = new WorldEnvironmentService(
    () => undefined
  );

  assert.deepEqual(service.read(), {
    success: false,
    error: "invalid-world-data"
  });
});

test("Rejects an invalid source constructor argument", () => {
  assert.throws(
    () => new WorldEnvironmentService(null),
    /Invalid world environment source/
  );
});

test("Rejects an invalid clock constructor argument", () => {
  assert.throws(
    () => new WorldEnvironmentService(
      () => validEnvironment,
      null
    ),
    /Invalid world environment clock/
  );
});

test("Repeated reads produce independent snapshots", () => {
  let currentTime = 100;

  const service = new WorldEnvironmentService(
    () => validEnvironment,
    () => currentTime
  );

  const first = service.read();

  currentTime = 200;

  const second = service.read();

  assert.equal(first.success, true);
  assert.equal(second.success, true);

  if (first.success && second.success) {
    assert.equal(first.snapshot.capturedAt, 100);
    assert.equal(second.snapshot.capturedAt, 200);

    assert.notEqual(
      first.snapshot,
      second.snapshot
    );

    assert.notEqual(
      first.snapshot.environment,
      second.snapshot.environment
    );
  }
});
