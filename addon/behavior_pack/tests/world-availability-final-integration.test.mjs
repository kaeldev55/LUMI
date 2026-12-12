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

function createPlayer(options = {}) {
  const {
    identity = true,
    position = true,
    dimension = true,
    health = true,
    hunger = true,
    inventory = true,
    inventorySize = 2,
    inventoryFailure = false
  } = options;

  const player = {
    getComponent(id) {
      if (id === "minecraft:health") {
        return health
          ? { currentValue: 20 }
          : undefined;
      }

      if (id === "minecraft:hunger") {
        return hunger
          ? { currentValue: 18 }
          : undefined;
      }

      if (id === "minecraft:inventory") {
        if (!inventory) {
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

  if (identity) {
    player.name = "FinalAuditTester";
  }

  if (position) {
    player.location = {
      x: 10,
      y: 64,
      z: 20
    };
  }

  if (dimension) {
    player.dimension = {
      id: "minecraft:overworld"
    };
  }

  return player;
}

async function renderWorld(options) {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  const result = await renderer.render(
    createPlayer(options)
  );

  assert.equal(result.status, "cancelled");
  assert.equal(presenter.definitions.length, 2);

  return presenter.definitions[1].body;
}

function readStatus(body, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = body.match(
    new RegExp(`^${escaped}: (Available|Partially available|Unavailable)$`, "m")
  );

  assert.ok(match, `Missing status line: ${label}`);

  return match[1];
}

test("Complete World data has consistent detail and summary states", async () => {
  const body = await renderWorld({});

  assert.equal(
    readStatus(body, "Identity status"),
    "Available"
  );

  assert.equal(
    readStatus(body, "Identity"),
    "Available"
  );

  assert.equal(
    readStatus(body, "Position status"),
    "Available"
  );

  assert.equal(
    readStatus(body, "Position"),
    "Available"
  );

  assert.equal(
    readStatus(body, "Dimension status"),
    "Available"
  );

  assert.equal(
    readStatus(body, "Dimension"),
    "Available"
  );

  assert.equal(
    readStatus(body, "Vitals status"),
    "Available"
  );

  assert.equal(
    readStatus(body, "Vitals"),
    "Available"
  );

  assert.equal(
    readStatus(body, "Inventory"),
    "Available"
  );

  assert.equal(
    readStatus(body, "Overall data status"),
    "Available"
  );
});

test("Partial vitals are consistent in detail and summary", async () => {
  const body = await renderWorld({
    health: true,
    hunger: false
  });

  assert.equal(
    readStatus(body, "Vitals status"),
    "Partially available"
  );

  assert.equal(
    readStatus(body, "Vitals"),
    "Partially available"
  );

  assert.equal(
    readStatus(body, "Overall data status"),
    "Partially available"
  );

  assert.match(body, /Health: 20/);
  assert.match(body, /Hunger: Unavailable/);
});

test("Partial inventory is not reported as fully available", async () => {
  const body = await renderWorld({
    inventory: true,
    inventorySize: 140,
    inventoryFailure: true
  });

  assert.equal(
    readStatus(body, "Inventory"),
    "Partially available"
  );

  assert.equal(
    readStatus(body, "Overall data status"),
    "Partially available"
  );

  assert.match(body, /partial/i);
});

test("Unavailable data is not represented as empty or fully available", async () => {
  const body = await renderWorld({
    identity: false,
    position: false,
    dimension: false,
    health: false,
    hunger: false,
    inventory: false
  });

  assert.equal(
    readStatus(body, "Identity status"),
    "Unavailable"
  );

  assert.equal(
    readStatus(body, "Position status"),
    "Unavailable"
  );

  assert.equal(
    readStatus(body, "Dimension status"),
    "Unavailable"
  );

  assert.equal(
    readStatus(body, "Vitals status"),
    "Unavailable"
  );

  assert.equal(
    readStatus(body, "Vitals"),
    "Unavailable"
  );

  assert.equal(
    readStatus(body, "Inventory"),
    "Unavailable"
  );

  assert.equal(
    readStatus(body, "Overall data status"),
    "Unavailable"
  );

  assert.match(body, /Gamertag: Unknown/);
  assert.match(body, /Coordinates: Unavailable/);
  assert.match(body, /Dimension: Unavailable/);
});
