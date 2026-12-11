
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

    if (this.responses.length === 0) {
      throw new Error("No response available.");
    }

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

test("/help displays chat command instructions", async () => {
  const {
    controller,
    presenter,
    renderer
  } = createEnvironment([
    { canceled: false, selection: 0 },
    {
      canceled: false,
      submitted: true,
      textValue: "/help"
    },
    { canceled: true }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "cancelled");

  const messages = controller.getMessages();

  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, "assistant");
  assert.match(messages[0].text, /\/clear/);
  assert.match(messages[0].text, /\/back/);

  assert.match(
    presenter.definitions[2].body,
    /LUMI CHAT HELP/
  );
});

test("/clear removes previous conversation history", async () => {
  const {
    controller,
    renderer
  } = createEnvironment([
    { canceled: false, selection: 0 },
    {
      canceled: false,
      submitted: true,
      textValue: "Halo LUMI"
    },
    {
      canceled: false,
      submitted: true,
      textValue: "/clear"
    },
    { canceled: true }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "cancelled");

  const messages = controller.getMessages();

  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, "system");
  assert.equal(messages[0].text, "Chat history cleared.");
});

test("/back returns to the home screen", async () => {
  const {
    presenter,
    renderer
  } = createEnvironment([
    { canceled: false, selection: 0 },
    {
      canceled: false,
      submitted: true,
      textValue: "/back"
    },
    { canceled: true }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "cancelled");
  assert.equal(result.finalScreen, "home");

  assert.equal(presenter.definitions.length, 3);
  assert.equal(
    presenter.definitions[1].title,
    "LUMI | Chat"
  );
  assert.equal(
    presenter.definitions[2].title,
    "LUMI"
  );
});

test("Unknown slash commands show an error message", async () => {
  const {
    controller,
    renderer
  } = createEnvironment([
    { canceled: false, selection: 0 },
    {
      canceled: false,
      submitted: true,
      textValue: "/unknown"
    },
    { canceled: true }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "cancelled");

  const messages = controller.getMessages();

  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, "system");
  assert.match(messages[0].text, /Unknown chat command/);
});

test("Chat commands are case insensitive", async () => {
  const {
    controller,
    renderer
  } = createEnvironment([
    { canceled: false, selection: 0 },
    {
      canceled: false,
      submitted: true,
      textValue: "/HELP"
    },
    { canceled: true }
  ]);

  await renderer.render({});

  const messages = controller.getMessages();

  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, "assistant");
  assert.match(messages[0].text, /LUMI CHAT HELP/);
});
