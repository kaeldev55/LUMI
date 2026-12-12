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

function createPlayer(items = []) {
  return {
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
              return items.find(
                (item) => item.slot === slot
              );
            }
          }
        };
      }

      return undefined;
    }
  };
}

test("World screen displays grouped inventory summary", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = createPlayer([
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: 12
    },
    {
      slot: 1,
      typeId: "minecraft:diamond",
      amount: 8
    },
    {
      slot: 2,
      typeId: "minecraft:bread",
      amount: 5
    }
  ]);

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /INVENTORY/);
  assert.match(body, /Occupied slots: 3\/36/);
  assert.match(body, /Unique item types: 2/);
  assert.match(body, /Total items: 25/);
  assert.match(
    body,
    /minecraft:diamond x20 \(2 stacks\)/
  );
  assert.match(
    body,
    /minecraft:bread x5 \(1 stacks\)/
  );
  assert.match(body, /Inventory status: Available/);
  assert.doesNotMatch(body, /Slot 0:/);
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

  const player = createPlayer([]);

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /Occupied slots: 0\/36/);
  assert.match(body, /Unique item types: 0/);
  assert.match(body, /Total items: 0/);
  assert.match(body, /Items: Empty/);
});

test("World screen limits visible item types", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = createPlayer([
    {
      slot: 0,
      typeId: "minecraft:diamond",
      amount: 20
    },
    {
      slot: 1,
      typeId: "minecraft:iron_ingot",
      amount: 15
    },
    {
      slot: 2,
      typeId: "minecraft:bread",
      amount: 5
    },
    {
      slot: 3,
      typeId: "minecraft:apple",
      amount: 6
    },
    {
      slot: 4,
      typeId: "minecraft:coal",
      amount: 4
    },
    {
      slot: 5,
      typeId: "minecraft:stick",
      amount: 3
    },
    {
      slot: 6,
      typeId: "minecraft:torch",
      amount: 2
    },
    {
      slot: 7,
      typeId: "minecraft:stone",
      amount: 2
    },
    {
      slot: 8,
      typeId: "minecraft:dirt",
      amount: 1
    }
  ]);

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /minecraft:diamond x20/);
  assert.match(body, /minecraft:stone x2/);
  assert.match(body, /And 1 more item types/);
  assert.doesNotMatch(body, /minecraft:dirt x1/);
});
