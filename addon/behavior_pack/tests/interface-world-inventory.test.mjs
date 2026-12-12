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

test("World screen displays inventory items", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = {
    name: "InventoryTester",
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
            size: 36,
            getItem(slot) {
              if (slot === 0) {
                return {
                  typeId: "minecraft:diamond",
                  amount: 12
                };
              }

              return undefined;
            }
          }
        };
      }

      return undefined;
    }
  };

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /INVENTORY/);
  assert.match(body, /Occupied slots: 1\/36/);
  assert.match(
    body,
    /Slot 0: minecraft:diamond x12/
  );
  assert.match(body, /Inventory status: Available/);
});

test("World screen displays unavailable inventory", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = {
    name: "NoInventoryTester",
    getComponent() {
      return undefined;
    }
  };

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /INVENTORY/);
  assert.match(body, /Status: Unavailable/);
});

test("World screen displays empty inventory", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = {
    getComponent() {
      return {
        container: {
          size: 36,
          getItem() {
            return undefined;
          }
        }
      };
    }
  };

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /Occupied slots: 0\/36/);
  assert.match(body, /Items: Empty/);
});

test("World screen limits visible inventory items", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = {
    getComponent() {
      return {
        container: {
          size: 12,
          getItem(slot) {
            return {
              typeId: `minecraft:item_${slot}`,
              amount: 1
            };
          }
        }
      };
    }
  };

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /Slot 0:/);
  assert.match(body, /Slot 7:/);
  assert.match(body, /And 4 more item stacks/);
  assert.doesNotMatch(body, /Slot 8:/);
});
