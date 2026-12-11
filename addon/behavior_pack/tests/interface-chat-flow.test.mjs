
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

function createTestEnvironment(responses) {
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

test("chat flow accepts a message and creates a local assistant reply", async () => {
  const {
    controller,
    presenter,
    renderer
  } = createTestEnvironment([
    {
      canceled: false,
      selection: 0
    },
    {
      canceled: false,
      submitted: true,
      textValue: "Halo LUMI!"
    },
    {
      canceled: true
    }
  ]);

  const result = await renderer.render({
    name: "Tester"
  });

  assert.equal(result.status, "cancelled");

  const messages = controller.getMessages();

  assert.equal(messages.length, 2);

  assert.equal(messages[0].role, "user");
  assert.equal(messages[0].text, "Halo LUMI!");

  assert.equal(messages[1].role, "assistant");
  assert.match(messages[1].text, /Halo/i);

  assert.equal(presenter.definitions.length, 3);

  assert.equal(
    presenter.definitions[1].title,
    "LUMI | Chat"
  );

  assert.ok(
    presenter.definitions[1].textInput
  );

  assert.match(
    presenter.definitions[2].body,
    /USER:\nHalo LUMI!/
  );

  assert.match(
    presenter.definitions[2].body,
    /ASSISTANT:/
  );
});

test("chat flow ignores an empty submitted message", async () => {
  const {
    controller,
    renderer
  } = createTestEnvironment([
    {
      canceled: false,
      selection: 0
    },
    {
      canceled: false,
      submitted: true,
      textValue: "   "
    },
    {
      canceled: true
    }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "cancelled");
  assert.equal(controller.getMessages().length, 0);
});

test("chat flow rejects messages exceeding the input limit", async () => {
  const {
    controller,
    renderer
  } = createTestEnvironment([
    {
      canceled: false,
      selection: 0
    },
    {
      canceled: false,
      submitted: true,
      textValue: "x".repeat(2001)
    },
    {
      canceled: true
    }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "cancelled");

  const messages = controller.getMessages();

  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, "system");
  assert.match(messages[0].text, /too long/i);
});

test("chat flow keeps multiple user and assistant messages", async () => {
  const {
    controller,
    presenter,
    renderer
  } = createTestEnvironment([
    {
      canceled: false,
      selection: 0
    },
    {
      canceled: false,
      submitted: true,
      textValue: "Halo"
    },
    {
      canceled: false,
      submitted: true,
      textValue: "Siapa kamu?"
    },
    {
      canceled: true
    }
  ]);

  const result = await renderer.render({});

  assert.equal(result.status, "cancelled");

  const messages = controller.getMessages();

  assert.equal(messages.length, 4);
  assert.equal(messages[0].role, "user");
  assert.equal(messages[1].role, "assistant");
  assert.equal(messages[2].role, "user");
  assert.equal(messages[3].role, "assistant");

  assert.match(
    presenter.definitions[3].body,
    /Siapa kamu/
  );
});
