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
      return { id: state.dimension };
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

            getItem() {
              return undefined;
            }
          }
        };
      }

      return undefined;
    }
  };

  return { player, state };
}

function createEnvironment() {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  return { presenter, renderer };
}

test("Runtime snapshot reflects availability changes on each World opening", async () => {
  const environment = createEnvironment();
  const source = createPlayer();

  await environment.renderer.render(source.player);

  const first =
    environment.presenter.definitions[1].body;

  assert.match(first, /Overall data status: Available/);

  source.state.vitalsAvailable = false;
  source.state.inventoryAvailable = false;

  await environment.renderer.render(source.player);

  const second =
    environment.presenter.definitions[3].body;

  assert.match(second, /Vitals status: Unavailable/);
  assert.match(second, /Inventory: Unavailable/);
  assert.match(second, /Overall data status: Partially available/);

  source.state.vitalsAvailable = true;
  source.state.inventoryAvailable = true;
  source.state.hunger = 8;

  await environment.renderer.render(source.player);

  const third =
    environment.presenter.definitions[5].body;

  assert.match(third, /Health: 20/);
  assert.match(third, /Hunger: 8/);
  assert.match(third, /Overall data status: Available/);
});

test("Snapshot preserves the availability state from its own render", async () => {
  const environment = createEnvironment();
  const source = createPlayer();

  source.state.inventoryAvailable = false;

  await environment.renderer.render(source.player);

  const first =
    environment.presenter.definitions[1].body;

  source.state.inventoryAvailable = true;

  assert.match(first, /Inventory: Unavailable/);
  assert.doesNotMatch(first, /Inventory: Available/);
});

test("Position and dimension availability are refreshed", async () => {
  const environment = createEnvironment();
  const source = createPlayer();

  await environment.renderer.render(source.player);

  source.state.x = Number.NaN;
  source.state.dimension = "";

  await environment.renderer.render(source.player);

  const body =
    environment.presenter.definitions[3].body;

  assert.match(body, /Coordinates: Unavailable/);
  assert.match(body, /Position status: Unavailable/);
  assert.match(body, /Dimension: Unavailable/);
  assert.match(body, /Dimension status: Unavailable/);
});

test("Player identity availability is refreshed", async () => {
  const environment = createEnvironment();
  const source = createPlayer();

  await environment.renderer.render(source.player);

  source.state.name = "";

  await environment.renderer.render(source.player);

  const body =
    environment.presenter.definitions[3].body;

  assert.match(body, /Gamertag: Unknown/);
  assert.match(body, /Identity status: Unavailable/);
});

test("Availability reads are repeated for every World opening", async () => {
  const environment = createEnvironment();
  const source = createPlayer();

  const counts = {
    health: 0,
    hunger: 0,
    inventory: 0
  };

  const original =
    source.player.getComponent.bind(source.player);

  source.player.getComponent = (id) => {
    if (id === "minecraft:health") counts.health++;
    if (id === "minecraft:hunger") counts.hunger++;
    if (id === "minecraft:inventory") counts.inventory++;

    return original(id);
  };

  await environment.renderer.render(source.player);
  await environment.renderer.render(source.player);
  await environment.renderer.render(source.player);

  assert.deepEqual(counts, {
    health: 3,
    hunger: 3,
    inventory: 3
  });
});
