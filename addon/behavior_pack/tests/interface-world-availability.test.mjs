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

function createEnvironment(responses) {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();

  presenter.responses = [...responses];

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  return {
    presenter,
    renderer
  };
}

function openWorldResponses() {
  return [
    { canceled: false, selection: 1 },
    { canceled: true }
  ];
}

function createCompletePlayer() {
  return {
    name: "AvailabilityTester",
    location: {
      x: 10,
      y: 64,
      z: 20
    },
    dimension: {
      id: "minecraft:overworld"
    },
    getComponent(id) {
      if (id === "minecraft:health") {
        return { currentValue: 20 };
      }

      if (id === "minecraft:hunger") {
        return { currentValue: 18 };
      }

      if (id === "minecraft:inventory") {
        return {
          container: {
            size: 36,
            getItem() {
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
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  await renderer.render(player);

  return presenter.definitions[1].body;
}

test("World screen displays all availability categories", async () => {
  const body = await renderWorld(createCompletePlayer());

  assert.match(body, /Identity status: Available/);
  assert.match(body, /Position status: Available/);
  assert.match(body, /Dimension status: Available/);
  assert.match(body, /Vitals status: Available/);
  assert.match(body, /Inventory status: Available/);

  assert.match(body, /WORLD DATA AVAILABILITY/);
  assert.match(body, /Overall data status: Available/);
});

test("Missing player identity is reported accurately", async () => {
  const player = createCompletePlayer();
  delete player.name;

  const body = await renderWorld(player);

  assert.match(body, /Identity status: Unavailable/);
  assert.match(body, /Overall data status: Partially available/);
});

test("Missing position is reported accurately", async () => {
  const player = createCompletePlayer();
  delete player.location;

  const body = await renderWorld(player);

  assert.match(body, /Position status: Unavailable/);
  assert.match(body, /Overall data status: Partially available/);
});

test("Missing dimension is reported accurately", async () => {
  const player = createCompletePlayer();
  delete player.dimension;

  const body = await renderWorld(player);

  assert.match(body, /Dimension status: Unavailable/);
  assert.match(body, /Overall data status: Partially available/);
});

test("Missing vitals are not reported as available", async () => {
  const player = createCompletePlayer();

  player.getComponent = (id) => {
    if (id === "minecraft:inventory") {
      return {
        container: {
          size: 36,
          getItem() {
            return undefined;
          }
        }
      };
    }

    return undefined;
  };

  const body = await renderWorld(player);

  assert.match(body, /Health: Unavailable/);
  assert.match(body, /Hunger: Unavailable/);
  assert.match(body, /Vitals status: Unavailable/);
  assert.match(body, /Vitals: Unavailable/);
});

test("Partially available vitals are reported as partial", async () => {
  const player = createCompletePlayer();

  player.getComponent = (id) => {
    if (id === "minecraft:health") {
      return { currentValue: 20 };
    }

    if (id === "minecraft:inventory") {
      return {
        container: {
          size: 36,
          getItem() {
            return undefined;
          }
        }
      };
    }

    return undefined;
  };

  const body = await renderWorld(player);

  assert.match(body, /Health: 20/);
  assert.match(body, /Hunger: Unavailable/);
  assert.match(body, /Vitals status: Partially available/);
});

test("Unavailable inventory is not reported as empty inventory", async () => {
  const player = {
    name: "NoInventory",
    location: {
      x: 1,
      y: 2,
      z: 3
    },
    dimension: {
      id: "minecraft:overworld"
    },
    getComponent(id) {
      if (id === "minecraft:health") {
        return { currentValue: 20 };
      }

      if (id === "minecraft:hunger") {
        return { currentValue: 20 };
      }

      return undefined;
    }
  };

  const body = await renderWorld(player);

  assert.match(body, /Status: Unavailable/);
  assert.match(body, /Inventory: Unavailable/);
  assert.doesNotMatch(body, /Items: Empty/);
});

test("Partially scanned inventory is reported as partial", async () => {
  const player = createCompletePlayer();

  player.getComponent = (id) => {
    if (id === "minecraft:health") {
      return { currentValue: 20 };
    }

    if (id === "minecraft:hunger") {
      return { currentValue: 20 };
    }

    if (id === "minecraft:inventory") {
      return {
        container: {
          size: 140,
          getItem(slot) {
            if (slot === 2) {
              throw new Error("Slot read failed");
            }

            return undefined;
          }
        }
      };
    }

    return undefined;
  };

  const body = await renderWorld(player);

  assert.match(body, /Inventory status: Partially available/);
  assert.match(body, /Inventory: Partially available/);
  assert.match(body, /Overall data status: Partially available/);
});

test("Null player data produces unavailable overall status", async () => {
  const body = await renderWorld(null);

  assert.match(body, /Identity status: Unavailable/);
  assert.match(body, /Position status: Unavailable/);
  assert.match(body, /Dimension status: Unavailable/);
  assert.match(body, /Vitals status: Unavailable/);
  assert.match(body, /Inventory: Unavailable/);
  assert.match(body, /Overall data status: Unavailable/);
});
