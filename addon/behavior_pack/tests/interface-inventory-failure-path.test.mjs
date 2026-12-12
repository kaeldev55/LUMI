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
    this.definitions.push(definition);
    return this.responses.shift();
  }
}

function createRenderer() {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();

  return {
    presenter,
    renderer: new InterfaceRenderer(
      controller,
      presenter
    )
  };
}

function createPlayer(getComponent) {
  return {
    name: "FailurePathTester",

    location: {
      x: 10,
      y: 64,
      z: 20
    },

    dimension: {
      id: "minecraft:overworld"
    },

    getComponent
  };
}

async function renderWorld(player) {
  const {
    presenter,
    renderer
  } = createRenderer();

  const result = await renderer.render(player);

  assert.equal(result.status, "cancelled");

  return presenter.definitions[1].body;
}

test("World screen handles inventory component read failure", async () => {
  const player = createPlayer((id) => {
    if (id === "minecraft:inventory") {
      throw new Error("Component access failed");
    }

    return undefined;
  });

  const body = await renderWorld(player);

  assert.match(body, /INVENTORY/);
  assert.match(body, /Status: Unavailable/);
});

test("World screen handles malformed inventory container", async () => {
  const player = createPlayer((id) => {
    if (id === "minecraft:inventory") {
      return {
        container: {
          size: "invalid",
          getItem() {
            return undefined;
          }
        }
      };
    }

    return undefined;
  });

  const body = await renderWorld(player);

  assert.match(body, /INVENTORY/);
  assert.match(body, /Status: Unavailable/);
});

test("World screen reports failed inventory slot reads", async () => {
  const player = createPlayer((id) => {
    if (id === "minecraft:inventory") {
      return {
        container: {
          size: 3,

          getItem() {
            throw new Error("Slot access failed");
          }
        }
      };
    }

    return undefined;
  });

  const body = await renderWorld(player);

  assert.match(body, /Occupied slots: 0\/3/);
  assert.match(body, /Empty slots: 0/);
  assert.match(body, /Failed slots: 3/);
  assert.match(body, /Scanned slots: 3\/3/);
  assert.match(body, /Inventory status: Partially available/);
});
