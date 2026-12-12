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
  responses = [];

  async show(player, definition) {
    this.definitions.push(definition);
    return this.responses.shift();
  }
}

function createPlayer({
  name = "ContractTester",
  location = { x: 10, y: 64, z: 20 },
  dimension = { id: "minecraft:overworld" },
  health = 20,
  hunger = 20,
  inventorySize = 36,
  inventoryFailure = false,
  inventoryUnavailable = false
} = {}) {
  return {
    name,
    location,
    dimension,

    getComponent(id) {
      if (id === "minecraft:health") {
        return health === null
          ? undefined
          : { currentValue: health };
      }

      if (id === "minecraft:hunger") {
        return hunger === null
          ? undefined
          : { currentValue: hunger };
      }

      if (id === "minecraft:inventory") {
        if (inventoryUnavailable) {
          return undefined;
        }

        return {
          container: {
            size: inventorySize,

            getItem(slot) {
              if (inventoryFailure && slot === 2) {
                throw new Error("Inventory slot unavailable");
              }

              return undefined;
            }
          }
        };
      }

      return undefined;
    }
  };
}

async function renderWorld(player) {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();

  presenter.responses = [
    { canceled: false, selection: 1 },
    { canceled: true }
  ];

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  const result = await renderer.render(player);

  assert.equal(result.status, "cancelled");
  assert.equal(presenter.definitions.length, 2);

  return presenter.definitions[1].body;
}

test("CONTRACT: complete player data is displayed as available", async () => {
  const body = await renderWorld(createPlayer());

  assert.match(body, /Identity status: Available/);
  assert.match(body, /Position status: Available/);
  assert.match(body, /Dimension status: Available/);
  assert.match(body, /Vitals status: Available/);
  assert.match(body, /Inventory: Available/);
  assert.match(body, /Overall data status: Available/);
});

test("CONTRACT: partial vitals are reflected in category and overall status", async () => {
  const body = await renderWorld(createPlayer({
    health: 20,
    hunger: null
  }));

  assert.match(body, /Health: 20/);
  assert.match(body, /Hunger: Unavailable/);
  assert.match(body, /Vitals status: Partially available/);
  assert.match(body, /Vitals: Partially available/);
  assert.match(body, /Overall data status: Partially available/);
});

test("CONTRACT: unavailable inventory is not presented as empty inventory", async () => {
  const body = await renderWorld(createPlayer({
    inventoryUnavailable: true
  }));

  assert.match(body, /Inventory: Unavailable/);
  assert.match(body, /Overall data status: Partially available/);
  assert.doesNotMatch(body, /Items: Empty/);
});

test("CONTRACT: partial inventory remains partial in World UI", async () => {
  const body = await renderWorld(createPlayer({
    inventorySize: 140,
    inventoryFailure: true
  }));

  assert.match(body, /Inventory status: Partially available/);
  assert.match(body, /Inventory: Partially available/);
  assert.match(body, /Overall data status: Partially available/);
});

test("CONTRACT: missing identity does not hide other available data", async () => {
  const body = await renderWorld(createPlayer({
    name: undefined
  }));

  assert.match(body, /Gamertag: Unknown/);
  assert.match(body, /Identity status: Unavailable/);
  assert.match(body, /Position status: Available/);
  assert.match(body, /Dimension status: Available/);
  assert.match(body, /Vitals status: Available/);
  assert.match(body, /Overall data status: Partially available/);
});

test("CONTRACT: invalid player input produces unavailable World status", async () => {
  const body = await renderWorld(null);

  assert.match(body, /Identity status: Unavailable/);
  assert.match(body, /Position status: Unavailable/);
  assert.match(body, /Dimension status: Unavailable/);
  assert.match(body, /Vitals status: Unavailable/);
  assert.match(body, /Inventory: Unavailable/);
  assert.match(body, /Overall data status: Unavailable/);
});
