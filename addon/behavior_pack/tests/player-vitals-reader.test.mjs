
import test from "node:test";
import assert from "node:assert/strict";

import {
  readPlayerVitals
} from "../scripts/interface/player-vitals-reader.js";

test("Reads health and hunger values", () => {
  const player = {
    getComponent(id) {
      if (id === "minecraft:health") {
        return { currentValue: 18 };
      }

      if (id === "minecraft:hunger") {
        return { currentValue: 15 };
      }

      return undefined;
    }
  };

  assert.deepEqual(
    readPlayerVitals(player),
    {
      health: 18,
      hunger: 15,
      healthAvailable: true,
      hungerAvailable: true
    }
  );
});

test("Returns unavailable values when components are missing", () => {
  const player = {
    getComponent() {
      return undefined;
    }
  };

  assert.deepEqual(
    readPlayerVitals(player),
    {
      health: null,
      hunger: null,
      healthAvailable: false,
      hungerAvailable: false
    }
  );
});

test("Handles a missing player", () => {
  assert.deepEqual(
    readPlayerVitals(null),
    {
      health: null,
      hunger: null,
      healthAvailable: false,
      hungerAvailable: false
    }
  );
});

test("Handles a player without getComponent", () => {
  assert.deepEqual(
    readPlayerVitals({}),
    {
      health: null,
      hunger: null,
      healthAvailable: false,
      hungerAvailable: false
    }
  );
});

test("Rejects invalid component values", () => {
  const player = {
    getComponent(id) {
      return {
        currentValue:
          id === "minecraft:health"
            ? NaN
            : -1
      };
    }
  };

  const result = readPlayerVitals(player);

  assert.equal(result.health, null);
  assert.equal(result.hunger, null);
  assert.equal(result.healthAvailable, false);
  assert.equal(result.hungerAvailable, false);
});

test("Handles component access errors safely", () => {
  const player = {
    getComponent() {
      throw new Error("Component unavailable");
    }
  };

  const result = readPlayerVitals(player);

  assert.equal(result.health, null);
  assert.equal(result.hunger, null);
});

test("Allows zero health and hunger values", () => {
  const player = {
    getComponent() {
      return { currentValue: 0 };
    }
  };

  const result = readPlayerVitals(player);

  assert.equal(result.health, 0);
  assert.equal(result.hunger, 0);
  assert.equal(result.healthAvailable, true);
  assert.equal(result.hungerAvailable, true);
});
