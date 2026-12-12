import test from "node:test";
import assert from "node:assert/strict";

import {
  InterfaceController
} from "../scripts/interface/interface-controller.js";

import {
  InterfaceRenderer
} from "../scripts/interface/interface-renderer.js";

class MockPresenter {
  definitions = [];

  responses = [
    { canceled: false, selection: 1 },
    { canceled: true }
  ];

  async show(player, definition) {
    this.definitions.push({
      ...definition,
      buttons: [...definition.buttons]
    });

    return this.responses.shift();
  }
}

function createPlayer(configuration) {
  const player = {
    getComponent(id) {
      if (id === "minecraft:health") {
        return configuration.health
          ? { currentValue: 20 }
          : undefined;
      }

      if (id === "minecraft:hunger") {
        return configuration.hunger
          ? { currentValue: 18 }
          : undefined;
      }

      if (id === "minecraft:inventory") {
        if (!configuration.inventory) {
          return undefined;
        }

        return {
          container: {
            size: 1,

            getItem() {
              return undefined;
            }
          }
        };
      }

      return undefined;
    }
  };

  if (configuration.identity) {
    player.name = "MatrixTester";
  }

  if (configuration.position) {
    player.location = {
      x: 10,
      y: 64,
      z: 20
    };
  }

  if (configuration.dimension) {
    player.dimension = {
      id: "minecraft:overworld"
    };
  }

  return player;
}

async function renderWorld(configuration) {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  await renderer.render(createPlayer(configuration));

  return presenter.definitions[1].body;
}

function expectedVitals(configuration) {
  if (configuration.health && configuration.hunger) {
    return "Available";
  }

  if (configuration.health || configuration.hunger) {
    return "Partially available";
  }

  return "Unavailable";
}

function expectedOverall(configuration) {
  const states = [
    configuration.identity
      ? "Available"
      : "Unavailable",

    configuration.position
      ? "Available"
      : "Unavailable",

    configuration.dimension
      ? "Available"
      : "Unavailable",

    expectedVitals(configuration),

    configuration.inventory
      ? "Available"
      : "Unavailable"
  ];

  if (states.every(state => state === "Available")) {
    return "Available";
  }

  if (states.some(state => state !== "Unavailable")) {
    return "Partially available";
  }

  return "Unavailable";
}

test("World UI reports correct availability for all 64 player data combinations", async (t) => {
  let verifiedCombinations = 0;

  for (let mask = 0; mask < 64; mask++) {
    const configuration = {
      identity: Boolean(mask & 1),
      position: Boolean(mask & 2),
      dimension: Boolean(mask & 4),
      health: Boolean(mask & 8),
      hunger: Boolean(mask & 16),
      inventory: Boolean(mask & 32)
    };

    await t.test(
      `Combination ${mask + 1}`,
      async () => {
        const body = await renderWorld(configuration);

        const expectedIdentity = configuration.identity
          ? "Available"
          : "Unavailable";

        const expectedPosition = configuration.position
          ? "Available"
          : "Unavailable";

        const expectedDimension = configuration.dimension
          ? "Available"
          : "Unavailable";

        const expectedInventory = configuration.inventory
          ? "Available"
          : "Unavailable";

        assert.ok(
          body.includes(
            `Identity status: ${expectedIdentity}`
          )
        );

        assert.ok(
          body.includes(
            `Position status: ${expectedPosition}`
          )
        );

        assert.ok(
          body.includes(
            `Dimension status: ${expectedDimension}`
          )
        );

        assert.ok(
          body.includes(
            `Vitals status: ${expectedVitals(configuration)}`
          )
        );

        assert.ok(
          body.includes(
            `Inventory: ${expectedInventory}`
          )
        );

        assert.ok(
          body.includes(
            `Overall data status: ${expectedOverall(configuration)}`
          )
        );

        verifiedCombinations++;
      }
    );
  }

  assert.equal(verifiedCombinations, 64);
});
