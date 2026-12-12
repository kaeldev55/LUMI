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

async function renderWorld(player) {
  const controller = new InterfaceController();
  const presenter = new MockPresenter();

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  const result = await renderer.render(player);

  assert.equal(result.status, "cancelled");

  return presenter.definitions[1].body;
}

test("World screen handles missing player identity", async () => {
  const body = await renderWorld({
    location: {
      x: 10,
      y: 64,
      z: 20
    },
    dimension: {
      id: "minecraft:overworld"
    },
    getComponent() {
      return undefined;
    }
  });

  assert.match(body, /Gamertag: Unknown/);
  assert.match(body, /Identity status: Unavailable/);
});

test("World screen rejects invalid player coordinates", async () => {
  const body = await renderWorld({
    name: "IntegrityTester",
    location: {
      x: NaN,
      y: Infinity,
      z: 20
    },
    dimension: {
      id: "minecraft:overworld"
    },
    getComponent() {
      return undefined;
    }
  });

  assert.match(body, /Coordinates: Unavailable/);
  assert.match(body, /Position status: Unavailable/);
  assert.doesNotMatch(body, /X: NaN/);
  assert.doesNotMatch(body, /Y: Infinity/);
});

test("World screen rejects invalid dimension identity", async () => {
  const body = await renderWorld({
    name: "IntegrityTester",
    location: {
      x: 10,
      y: 64,
      z: 20
    },
    dimension: {
      id: ""
    },
    getComponent() {
      return undefined;
    }
  });

  assert.match(body, /Dimension: Unavailable/);
  assert.match(body, /Dimension status: Unavailable/);
});

test("Unavailable player components are not presented as empty inventory", async () => {
  const body = await renderWorld({
    name: "IntegrityTester",
    location: {
      x: 10,
      y: 64,
      z: 20
    },
    dimension: {
      id: "minecraft:overworld"
    },
    getComponent() {
      return undefined;
    }
  });

  assert.match(body, /Health: Unavailable/);
  assert.match(body, /Hunger: Unavailable/);
  assert.match(body, /Vitals status: Unavailable/);
  assert.match(body, /Inventory: Unavailable/);
  assert.doesNotMatch(body, /Items: Empty/);
});

test("Valid world data remains visible when vitals are unavailable", async () => {
  const body = await renderWorld({
    name: "IntegrityTester",
    location: {
      x: 12,
      y: 70,
      z: -8
    },
    dimension: {
      id: "minecraft:overworld"
    },
    getComponent() {
      return undefined;
    }
  });

  assert.match(body, /Gamertag: IntegrityTester/);
  assert.match(body, /X: 12\.00/);
  assert.match(body, /Y: 70\.00/);
  assert.match(body, /Z: -8\.00/);
  assert.match(body, /Dimension: minecraft:overworld/);
  assert.match(body, /Vitals status: Unavailable/);
  assert.match(body, /Overall data status: Partially available/);
});
