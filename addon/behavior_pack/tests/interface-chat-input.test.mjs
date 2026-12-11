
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

test("chat screen accepts a message and stores a local assistant reply", async () => {
  const controller = new InterfaceController();
  const presenter = new MockDialogPresenter();

  presenter.responses = [
    { canceled: false, selection: 0 },
    {
      canceled: false,
      submitted: true,
      textValue: "Hello LUMI"
    },
    { canceled: true }
  ];

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  const result = await renderer.render({
    name: "Tester"
  });

  const messages = controller.getMessages();

  assert.equal(result.status, "cancelled");
  assert.equal(messages.length, 2);

  assert.equal(messages[0].role, "user");
  assert.equal(messages[0].text, "Hello LUMI");

  assert.equal(messages[1].role, "assistant");
  assert.match(messages[1].text, /Halo/i);

  assert.equal(
    presenter.definitions[1].title,
    "LUMI | Chat"
  );

  assert.ok(presenter.definitions[1].textInput);

  assert.match(
    presenter.definitions[2].body,
    /ASSISTANT:/
  );
});

test("chat screen ignores empty submitted messages", async () => {
  const controller = new InterfaceController();
  const presenter = new MockDialogPresenter();

  presenter.responses = [
    { canceled: false, selection: 0 },
    {
      canceled: false,
      submitted: true,
      textValue: "   "
    },
    { canceled: true }
  ];

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  await renderer.render({});

  assert.equal(controller.getMessages().length, 0);
});

test("chat screen rejects messages exceeding the limit", async () => {
  const controller = new InterfaceController();
  const presenter = new MockDialogPresenter();

  presenter.responses = [
    { canceled: false, selection: 0 },
    {
      canceled: false,
      submitted: true,
      textValue: "x".repeat(2001)
    },
    { canceled: true }
  ];

  const renderer = new InterfaceRenderer(
    controller,
    presenter
  );

  await renderer.render({});

  const messages = controller.getMessages();

  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, "system");
  assert.match(messages[0].text, /too long/i);
});
