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
    controller,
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

test("World screen displays live player identity and position", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = {
    name: "LumiTester",
    location: {
      x: 120.5,
      y: 64,
      z: -32.25
    },
    dimension: {
      id: "minecraft:overworld"
    }
  };

  await renderer.render(player);

  const worldScreen = presenter.definitions[1];

  assert.equal(
    worldScreen.title,
    "LUMI | World"
  );

  assert.match(worldScreen.body, /LumiTester/);
  assert.match(worldScreen.body, /120\.50/);
  assert.match(worldScreen.body, /64\.00/);
  assert.match(worldScreen.body, /-32\.25/);
  assert.match(worldScreen.body, /minecraft:overworld/);

  assert.match(worldScreen.body, /Identity status: Available/);
  assert.match(worldScreen.body, /Position status: Available/);
  assert.match(worldScreen.body, /Dimension status: Available/);

  assert.match(
    worldScreen.body,
    /Overall data status: Partially available/
  );
});

test("World screen handles unavailable player data", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  await renderer.render(null);

  const body = presenter.definitions[1].body;

  assert.match(body, /Identity status: Unavailable/);
  assert.match(body, /Position status: Unavailable/);
  assert.match(body, /Dimension status: Unavailable/);
  assert.match(body, /Overall data status: Unavailable/);
});

test("World screen reports partial player data", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  await renderer.render({
    name: "PartialTester",
    location: {
      x: 10,
      y: 70,
      z: 20
    }
  });

  const body = presenter.definitions[1].body;

  assert.match(body, /PartialTester/);
  assert.match(body, /X: 10\.00/);
  assert.match(body, /Y: 70\.00/);
  assert.match(body, /Z: 20\.00/);
  assert.match(body, /Dimension: Unavailable/);
  assert.match(body, /Dimension status: Unavailable/);
  assert.match(body, /Overall data status: Partially available/);
});
