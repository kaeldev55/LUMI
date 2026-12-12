
import test from "node:test";
import assert from "node:assert/strict";

import {
  WorldAwarenessDialogPresenter
} from "../scripts/interface/world-awareness-dialog-presenter.js";

class MockPresenter {
  definitions = [];

  async show(player, definition) {
    this.definitions.push(definition);

    return {
      canceled: true
    };
  }
}

function createFreshAwareness() {
  return {
    read() {
      return {
        status: "fresh",
        context: {
          capturedAt: 1000,
          ageMs: 0,
          runtimeVerified: false,
          clock: {
            status: "available",
            value: {
              day: 42,
              timeOfDay: 6000
            }
          },
          dimension: {
            status: "available",
            value: {
              dimensionId: "minecraft:overworld"
            }
          },
          biome: {
            status: "available",
            value: {
              biomeId: "minecraft:forest"
            }
          },
          weather: {
            status: "experimental",
            value: {
              type: "Clear",
              isRaining: false,
              isThundering: false
            },
            note: "Weather API is experimental."
          }
        }
      };
    }
  };
}

test("Adds world awareness context to World screen", async () => {
  const presenter = new MockPresenter();

  const bridge = new WorldAwarenessDialogPresenter(
    presenter,
    createFreshAwareness()
  );

  await bridge.show({}, {
    title: "LUMI | World",
    body: "PLAYER DATA",
    buttons: ["Back to Home"]
  });

  assert.equal(presenter.definitions.length, 1);

  const body = presenter.definitions[0].body;

  assert.match(body, /PLAYER DATA/);
  assert.match(body, /WORLD AWARENESS/);
  assert.match(body, /Day 42, 12:00/);
  assert.match(body, /minecraft:overworld/);
  assert.match(body, /minecraft:forest/);
  assert.match(body, /Weather: experimental:/);
  assert.match(body, /Runtime verification: not verified/);
});

test("Does not modify non-World screens", async () => {
  const presenter = new MockPresenter();

  const bridge = new WorldAwarenessDialogPresenter(
    presenter,
    createFreshAwareness()
  );

  await bridge.show({}, {
    title: "LUMI | Chat",
    body: "CHAT CONTENT",
    buttons: []
  });

  assert.equal(
    presenter.definitions[0].body,
    "CHAT CONTENT"
  );
});

test("Displays unavailable context without inventing values", async () => {
  const presenter = new MockPresenter();

  const awareness = {
    read() {
      return {
        status: "empty",
        context: null
      };
    }
  };

  const bridge = new WorldAwarenessDialogPresenter(
    presenter,
    awareness
  );

  await bridge.show({}, {
    title: "LUMI | World",
    body: "PLAYER DATA",
    buttons: ["Back to Home"]
  });

  const body = presenter.definitions[0].body;

  assert.match(body, /No world snapshot is available/);
  assert.doesNotMatch(body, /minecraft:overworld/);
});
