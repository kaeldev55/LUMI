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

function createEnvironment() {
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

  return {
    presenter,
    renderer
  };
}

function createPlayer({
  size = 36,
  items = [],
  failedSlots = []
} = {}) {
  return {
    name: "PipelineTester",

    location: {
      x: 10,
      y: 64,
      z: 20
    },

    dimension: {
      id: "minecraft:overworld"
    },

    getComponent(id) {
      if (id !== "minecraft:inventory") {
        return undefined;
      }

      return {
        container: {
          size,

          getItem(slot) {
            if (failedSlots.includes(slot)) {
              throw new Error("Slot read failed");
            }

            return items.find(
              (item) => item.slot === slot
            );
          }
        }
      };
    }
  };
}

test("World screen preserves partial and truncated inventory state", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment();

  const player = createPlayer({
    size: 140,

    items: [
      {
        slot: 0,
        typeId: "minecraft:diamond",
        amount: 12
      }
    ],

    failedSlots: [1]
  });

  const result = await renderer.render(player);

  assert.equal(result.status, "cancelled");

  const body = presenter.definitions[1].body;

  assert.match(body, /INVENTORY/);
  assert.match(body, /Occupied slots: 1\/140/);
  assert.match(body, /Failed slots: 1/);
  assert.match(body, /Scanned slots: 128\/140/);
  assert.match(body, /Inventory status: Partially available/);
  assert.match(body, /Inventory scan reached its safety limit/);
  assert.match(body, /minecraft:diamond x12/);
});

test("World screen reports complete inventory when all slots are readable", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment();

  const player = createPlayer({
    size: 36,

    items: [
      {
        slot: 0,
        typeId: "minecraft:diamond",
        amount: 10
      },
      {
        slot: 1,
        typeId: "minecraft:bread",
        amount: 5
      }
    ]
  });

  const result = await renderer.render(player);

  assert.equal(result.status, "cancelled");

  const body = presenter.definitions[1].body;

  assert.match(body, /Occupied slots: 2\/36/);
  assert.match(body, /Empty slots: 34/);
  assert.match(body, /Failed slots: 0/);
  assert.match(body, /Scanned slots: 36\/36/);
  assert.match(body, /Inventory status: Available/);
  assert.doesNotMatch(body, /safety limit/);
});

test("World screen does not display invalid inventory stacks as valid items", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment();

  const player = createPlayer({
    size: 36,

    items: [
      {
        slot: 0,
        typeId: "",
        amount: 10
      },
      {
        slot: 1,
        typeId: "minecraft:diamond",
        amount: 5
      }
    ]
  });

  const result = await renderer.render(player);

  assert.equal(result.status, "cancelled");

  const body = presenter.definitions[1].body;

  assert.match(body, /Failed slots: 1/);
  assert.match(body, /Inventory status: Partially available/);
  assert.match(body, /minecraft:diamond x5/);
  assert.doesNotMatch(body, /undefined x10/);
});
