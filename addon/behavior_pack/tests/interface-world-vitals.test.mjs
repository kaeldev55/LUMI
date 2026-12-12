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

test("World screen displays health and hunger", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = {
    name: "VitalsTester",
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
        return { currentValue: 18 };
      }

      if (id === "minecraft:hunger") {
        return { currentValue: 14 };
      }

      return undefined;
    }
  };

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /VITALS/);
  assert.match(body, /Health: 18/);
  assert.match(body, /Hunger: 14/);
  assert.match(body, /Vitals status: Available/);
});

test("World screen marks missing vitals as unavailable", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = {
    name: "NoVitalsTester",
    location: {
      x: 1,
      y: 2,
      z: 3
    },
    dimension: {
      id: "minecraft:overworld"
    },
    getComponent() {
      return undefined;
    }
  };

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /Health: Unavailable/);
  assert.match(body, /Hunger: Unavailable/);
  assert.match(body, /Vitals status: Unavailable/);
});

test("World screen supports partially available vitals", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = {
    name: "PartialVitalsTester",
    getComponent(id) {
      if (id === "minecraft:health") {
        return { currentValue: 20 };
      }

      return undefined;
    }
  };

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /Health: 20/);
  assert.match(body, /Hunger: Unavailable/);
  assert.match(body, /Vitals status: Partially available/);
});

test("World screen handles a player without component access", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  await renderer.render({
    name: "BasicTester"
  });

  const body = presenter.definitions[1].body;

  assert.match(body, /Health: Unavailable/);
  assert.match(body, /Hunger: Unavailable/);
  assert.match(body, /Vitals status: Unavailable/);
});

test("World screen handles invalid component values", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment(openWorldResponses());

  const player = {
    getComponent() {
      return {
        currentValue: NaN
      };
    }
  };

  await renderer.render(player);

  const body = presenter.definitions[1].body;

  assert.match(body, /Health: Unavailable/);
  assert.match(body, /Hunger: Unavailable/);
  assert.match(body, /Vitals status: Unavailable/);
});
