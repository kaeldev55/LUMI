
import test from "node:test";
import assert from "node:assert/strict";

import {
  InterfaceStateManager
} from "../scripts/interface/ui-state.js";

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

test("Settings use enabled defaults", () => {
  const state = new InterfaceStateManager();
  const preferences = state.getSnapshot().preferences;

  assert.equal(preferences.systemNotifications, true);
  assert.equal(preferences.actionConfirmations, true);
});

test("System notifications can be disabled", () => {
  const controller = new InterfaceController();

  controller.setSystemNotifications(false);

  assert.equal(
    controller.getViewModel().snapshot.preferences.systemNotifications,
    false
  );
});

test("Action confirmations can be disabled", () => {
  const controller = new InterfaceController();

  controller.setActionConfirmations(false);

  assert.equal(
    controller.getViewModel().snapshot.preferences.actionConfirmations,
    false
  );
});

test("Reset settings restores all default preferences", () => {
  const controller = new InterfaceController();

  controller.setSystemNotifications(false);
  controller.setActionConfirmations(false);

  controller.resetSettings();

  const preferences =
    controller.getViewModel().snapshot.preferences;

  assert.equal(preferences.systemNotifications, true);
  assert.equal(preferences.actionConfirmations, true);
  assert.equal(preferences.floatingButtonVisible, true);
  assert.equal(preferences.floatingButtonLocked, false);
  assert.equal(preferences.floatingButtonSize, "standard");
  assert.equal(preferences.floatingButtonOpacity, 1);
  assert.equal(preferences.floatingButtonGlow, true);
  assert.deepEqual(
    preferences.floatingButtonPosition,
    { x: 0.92, y: 0.5 }
  );
});

test("Settings screen displays current preference states", async () => {
  const {
    presenter,
    renderer
  } = createRenderer([
    { canceled: false, selection: 2 },
    { canceled: true }
  ]);

  await renderer.render({});

  const settingsDefinition = presenter.definitions[1];

  assert.equal(settingsDefinition.title, "LUMI | Settings");
  assert.match(settingsDefinition.body, /System notifications: ON/);
  assert.match(settingsDefinition.body, /Action confirmations: ON/);
  assert.equal(settingsDefinition.buttons.length, 4);
});

test("Renderer toggles system notifications", async () => {
  const {
    controller,
    presenter,
    renderer
  } = createRenderer([
    { canceled: false, selection: 2 },
    { canceled: false, selection: 0 },
    { canceled: true }
  ]);

  await renderer.render({});

  assert.equal(
    controller.getViewModel().snapshot.preferences.systemNotifications,
    false
  );

  assert.match(
    presenter.definitions[2].body,
    /System notifications: OFF/
  );
});

test("Renderer toggles action confirmations", async () => {
  const {
    controller,
    presenter,
    renderer
  } = createRenderer([
    { canceled: false, selection: 2 },
    { canceled: false, selection: 1 },
    { canceled: true }
  ]);

  await renderer.render({});

  assert.equal(
    controller.getViewModel().snapshot.preferences.actionConfirmations,
    false
  );

  assert.match(
    presenter.definitions[2].body,
    /Action confirmations: OFF/
  );
});

test("Renderer resets settings", async () => {
  const controller = new InterfaceController();

  controller.setSystemNotifications(false);
  controller.setActionConfirmations(false);

  const presenter = new MockDialogPresenter();

  presenter.responses = [
    { canceled: false, selection: 0 },
    { canceled: false, selection: 2 },
    { canceled: true }
  ];

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  controller.open("settings");

  await renderer.render({});

  const preferences =
    controller.getViewModel().snapshot.preferences;

  assert.equal(preferences.systemNotifications, true);
  assert.equal(preferences.actionConfirmations, true);
});

test("Renderer returns to home from settings", async () => {
  const {
    presenter,
    renderer
  } = createRenderer([
    { canceled: false, selection: 2 },
    { canceled: false, selection: 3 },
    { canceled: true }
  ]);

  await renderer.render({});

  assert.equal(presenter.definitions[2].title, "LUMI");
});
