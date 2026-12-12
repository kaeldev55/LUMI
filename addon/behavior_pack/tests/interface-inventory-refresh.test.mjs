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
    { canceled: true },
    { canceled: false, selection: 1 },
    { canceled: true }
  ];

  async show(player, definition) {
    this.definitions.push(definition);
    return this.responses.shift();
  }
}

function createPlayer() {
  let itemAmount = 5;

  const player = {
    name: "InventoryRefreshTester",

    location: {
      x: 10,
      y: 64,
      z: 20
    },

    dimension: {
      id: "minecraft:overworld"
    },

    getComponent(id) {
      if (id === "minecraft:inventory") {
        return {
          container: {
            size: 2,

            getItem(slot) {
              if (slot !== 0) {
                return undefined;
              }

              return {
                typeId: "minecraft:diamond",
                amount: itemAmount
              };
            }
          }
        };
      }

      return undefined;
    }
  };

  return {
    player,

    setItemAmount(amount) {
      itemAmount = amount;
    }
  };
}

test("World screen refreshes inventory on each opening", async () => {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();
  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  const inventory = createPlayer();

  const firstResult = await renderer.render(
    inventory.player
  );

  assert.equal(firstResult.status, "cancelled");

  const firstWorld = presenter.definitions[1].body;

  assert.match(firstWorld, /minecraft:diamond x5/);

  inventory.setItemAmount(12);

  const secondResult = await renderer.render(
    inventory.player
  );

  assert.equal(secondResult.status, "cancelled");

  const secondWorld = presenter.definitions[3].body;

  assert.match(secondWorld, /minecraft:diamond x12/);
  assert.doesNotMatch(secondWorld, /minecraft:diamond x5/);
});

test("World screen does not retain previous inventory snapshot", async () => {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();
  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  const inventory = createPlayer();

  await renderer.render(inventory.player);

  inventory.setItemAmount(1);

  await renderer.render(inventory.player);

  const latestWorld = presenter.definitions[3].body;

  assert.match(latestWorld, /minecraft:diamond x1/);
});

test("Inventory refresh preserves player identity and world data", async () => {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();
  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  const inventory = createPlayer();

  await renderer.render(inventory.player);

  const world = presenter.definitions[1].body;

  assert.match(world, /InventoryRefreshTester/);
  assert.match(world, /minecraft:overworld/);
  assert.match(world, /X: 10\.00/);
  assert.match(world, /Y: 64\.00/);
  assert.match(world, /Z: 20\.00/);
});
