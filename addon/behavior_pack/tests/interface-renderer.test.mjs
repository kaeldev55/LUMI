
import test from "node:test";
import assert from "node:assert/strict";

import {
  InterfaceController
} from "../scripts/interface/interface-controller.js";

import {
  InterfaceRenderer
} from "../scripts/interface/interface-renderer.js";

class MockDialogPresenter {
  definitions = [];
  responses = [];

  async show(player, definition) {
    this.definitions.push(definition);

    if (this.responses.length === 0) {
      throw new Error("No mock response available.");
    }

    return this.responses.shift();
  }
}

function createRenderer(responses = []) {
  const controller = new InterfaceController();
  const presenter = new MockDialogPresenter();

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

test("Renderer opens the home screen", async () => {
  const {
    controller,
    presenter,
    renderer
  } = createRenderer([
    { canceled: true }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "cancelled");
  assert.equal(presenter.definitions.length, 1);
  assert.equal(presenter.definitions[0].title, "LUMI");
  assert.deepEqual(
    presenter.definitions[0].buttons,
    ["Chat", "World", "Settings", "Close"]
  );
  assert.equal(
    controller.getViewModel().snapshot.isOpen,
    false
  );
});

test("Renderer navigates from home to chat", async () => {
  const {
    controller,
    presenter,
    renderer
  } = createRenderer([
    { canceled: false, selection: 0 },
    { canceled: true }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "cancelled");
  assert.equal(presenter.definitions.length, 2);
  assert.equal(
    presenter.definitions[1].title,
    "LUMI | Chat"
  );
  assert.equal(
    controller.getViewModel().snapshot.isOpen,
    false
  );
});

test("Renderer navigates to world screen", async () => {
  const {
    presenter,
    renderer
  } = createRenderer([
    { canceled: false, selection: 1 },
    { canceled: true }
  ]);

  await renderer.render({});

  assert.equal(
    presenter.definitions[1].title,
    "LUMI | World"
  );
});

test("Renderer navigates to settings screen", async () => {
  const {
    presenter,
    renderer
  } = createRenderer([
    { canceled: false, selection: 2 },
    { canceled: true }
  ]);

  await renderer.render({});

  assert.equal(
    presenter.definitions[1].title,
    "LUMI | Settings"
  );
});

test("Renderer closes from the home screen", async () => {
  const {
    controller,
    renderer
  } = createRenderer([
    { canceled: false, selection: 3 }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "closed");
  assert.equal(
    controller.getViewModel().snapshot.isOpen,
    false
  );
});

test("Renderer returns to home from a child screen", async () => {
  const {
    presenter,
    renderer
  } = createRenderer([
    { canceled: false, selection: 1 },
    { canceled: false, selection: 0 },
    { canceled: true }
  ]);

  await renderer.render({});

  assert.equal(presenter.definitions.length, 3);
  assert.equal(
    presenter.definitions[1].title,
    "LUMI | World"
  );
  assert.equal(
    presenter.definitions[2].title,
    "LUMI"
  );
});

test("Renderer rejects invalid selections", async () => {
  const {
    renderer
  } = createRenderer([
    { canceled: false, selection: 99 }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "failed");
  assert.match(result.error, /Invalid dialog selection/);
});

test("Renderer handles presenter errors", async () => {
  const {
    renderer
  } = createRenderer([]);

  const result = await renderer.render({});

  assert.equal(result.status, "failed");
  assert.match(result.error, /No mock response/);
});

test("Renderer limits repeated navigation", async () => {
  const {
    presenter,
    renderer
  } = createRenderer(
    Array.from(
      { length: 20 },
      () => ({
        canceled: false,
        selection: 0
      })
    )
  );

  const result = await renderer.render({});

  assert.equal(result.status, "transition-limit");
  assert.equal(result.transitions, 12);
  assert.equal(presenter.definitions.length, 12);
});
    
