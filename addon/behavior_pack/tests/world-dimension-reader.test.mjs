import test from "node:test";
import assert from "node:assert/strict";

import {
  readWorldDimension
} from "../scripts/world/world-dimension-reader.js";

test("Reads overworld dimension", () => {
  const result = readWorldDimension({
    dimension: {
      id: "minecraft:overworld"
    }
  });

  assert.deepEqual(result, {
    success: true,
    snapshot: {
      dimensionId: "minecraft:overworld"
    }
  });
});

test("Reads nether dimension", () => {
  const result = readWorldDimension({
    dimension: {
      id: "minecraft:nether"
    }
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(
      result.snapshot.dimensionId,
      "minecraft:nether"
    );
  }
});

test("Reads end dimension", () => {
  const result = readWorldDimension({
    dimension: {
      id: "minecraft:the_end"
    }
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(
      result.snapshot.dimensionId,
      "minecraft:the_end"
    );
  }
});

test("Rejects missing source", () => {
  assert.deepEqual(
    readWorldDimension(null),
    {
      success: false,
      error: "dimension-source-unavailable"
    }
  );
});

test("Rejects missing dimension", () => {
  assert.deepEqual(
    readWorldDimension({}),
    {
      success: false,
      error: "dimension-source-unavailable"
    }
  );
});

test("Rejects empty dimension ID", () => {
  assert.deepEqual(
    readWorldDimension({
      dimension: {
        id: " "
      }
    }),
    {
      success: false,
      error: "invalid-dimension-data"
    }
  );
});

test("Rejects non-string dimension ID", () => {
  assert.deepEqual(
    readWorldDimension({
      dimension: {
        id: 123
      }
    }),
    {
      success: false,
      error: "invalid-dimension-data"
    }
  );
});

test("Handles throwing dimension getter", () => {
  const source = {
    get dimension() {
      throw new Error("Dimension unavailable");
    }
  };

  assert.deepEqual(
    readWorldDimension(source),
    {
      success: false,
      error: "dimension-source-failed"
    }
  );
});

test("Creates independent snapshots", () => {
  const source = {
    dimension: {
      id: "minecraft:overworld"
    }
  };

  const first = readWorldDimension(source);
  const second = readWorldDimension(source);

  assert.equal(first.success, true);
  assert.equal(second.success, true);

  if (first.success && second.success) {
    assert.notEqual(first.snapshot, second.snapshot);
  }
});
