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
    this.definitions.push({
      ...definition,
      buttons: [...definition.buttons]
    });

    return this.responses.shift();
  }
}

function createPlayer() {
  const state = {
    name: "SnapshotTester",
    x: 10,
    y: 64,
    z: 20,
    dimension: "minecraft:overworld",
    health: 20,
    hunger: 20,
    itemAmount: 5,
    inventoryAvailable: true,
    vitalsAvailable: true
  };

  const player = {
    get name() {
      return state.name;
    },

    get location() {
      return {
        x: state.x,
        y: state.y,
        z: state.z
      };
    },

    get dimension() {
      return {
        id: state.dimension
      };
    },

    getComponent(id) {
      if (
        id === "minecraft:health" ||
        id === "minecraft:hunger"
      ) {
        if (!state.vitalsAvailable) {
          return undefined;
        }

        return {
          currentValue:
            id === "minecraft:health"
              ? state.health
              : state.hunger
        };
      }

      if (id === "minecraft:inventory") {
        if (!state.inventoryAvailable) {
          return undefined;
        }

        return {
          container: {
            size: 2,

            getItem(slot) {
              if (slot !== 0) {
                return undefined;
              }

              return {
                typeId: "minecraft:diamond",
                amount: state.itemAmount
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
    state
  };
}

function createEnvironment() {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  return {
    presenter,
    renderer
  };
}

test("World screen reflects updated player data on the next opening", async () => {
  const environment = createEnvironment();
  const inventory = createPlayer();

  await environment.renderer.render(inventory.player);

  const firstSnapshot =
    environment.presenter.definitions[1].body;

  assert.match(firstSnapshot, /X: 10\.00/);
  assert.match(firstSnapshot, /Health: 20/);
  assert.match(firstSnapshot, /Hunger: 20/);
  assert.match(firstSnapshot, /minecraft:diamond x5/);

  inventory.state.x = 45;
  inventory.state.y = 80;
  inventory.state.z = -12;
  inventory.state.dimension = "minecraft:the_nether";
  inventory.state.health = 14;
  inventory.state.hunger = 9;
  inventory.state.itemAmount = 12;

  await environment.renderer.render(inventory.player);

  const secondSnapshot =
    environment.presenter.definitions[3].body;

  assert.match(secondSnapshot, /X: 45\.00/);
  assert.match(secondSnapshot, /Y: 80\.00/);
  assert.match(secondSnapshot, /Z: -12\.00/);
  assert.match(secondSnapshot, /minecraft:the_nether/);
  assert.match(secondSnapshot, /Health: 14/);
  assert.match(secondSnapshot, /Hunger: 9/);
  assert.match(secondSnapshot, /minecraft:diamond x12/);
});

test("Previously rendered snapshot does not change after source mutation", async () => {
  const environment = createEnvironment();
  const inventory = createPlayer();

  await environment.renderer.render(inventory.player);

  const firstSnapshot =
    environment.presenter.definitions[1].body;

  inventory.state.x = 100;
  inventory.state.health = 1;
  inventory.state.itemAmount = 1;

  assert.match(firstSnapshot, /X: 10\.00/);
  assert.match(firstSnapshot, /Health: 20/);
  assert.match(firstSnapshot, /minecraft:diamond x5/);

  assert.doesNotMatch(firstSnapshot, /X: 100\.00/);
  assert.doesNotMatch(firstSnapshot, /Health: 1/);
  assert.doesNotMatch(firstSnapshot, /minecraft:diamond x1/);
});

test("World screen handles unavailable-to-available data transition", async () => {
  const environment = createEnvironment();
  const inventory = createPlayer();

  inventory.state.inventoryAvailable = false;
  inventory.state.vitalsAvailable = false;

  await environment.renderer.render(inventory.player);

  const unavailableSnapshot =
    environment.presenter.definitions[1].body;

  assert.match(unavailableSnapshot, /Health: Unavailable/);
  assert.match(unavailableSnapshot, /Hunger: Unavailable/);
  assert.match(unavailableSnapshot, /Status: Unavailable/);

  inventory.state.inventoryAvailable = true;
  inventory.state.vitalsAvailable = true;

  await environment.renderer.render(inventory.player);

  const availableSnapshot =
    environment.presenter.definitions[3].body;

  assert.match(availableSnapshot, /Health: 20/);
  assert.match(availableSnapshot, /Hunger: 20/);
  assert.match(availableSnapshot, /minecraft:diamond x5/);
});

test("Each World opening reads current player components again", async () => {
  const environment = createEnvironment();
  const inventory = createPlayer();

  const readCounts = {
    health: 0,
    hunger: 0,
    inventory: 0
  };

  const originalGetComponent =
    inventory.player.getComponent.bind(inventory.player);

  inventory.player.getComponent = (id) => {
    if (id === "minecraft:health") {
      readCounts.health++;
    }

    if (id === "minecraft:hunger") {
      readCounts.hunger++;
    }

    if (id === "minecraft:inventory") {
      readCounts.inventory++;
    }

    return originalGetComponent(id);
  };

  await environment.renderer.render(inventory.player);

  assert.equal(readCounts.health, 1);
  assert.equal(readCounts.hunger, 1);
  assert.equal(readCounts.inventory, 1);

  await environment.renderer.render(inventory.player);

  assert.equal(readCounts.health, 2);
  assert.equal(readCounts.hunger, 2);
  assert.equal(readCounts.inventory, 2);
});
