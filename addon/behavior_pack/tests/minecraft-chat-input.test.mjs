
import test from "node:test";
import assert from "node:assert/strict";

import {
  MinecraftUIDialogAdapter
} from "../scripts/interface/minecraft-ui-adapter.js";

class MockModalForm {
  constructor(response) {
    this.response = response;
    this.titleValue = "";
    this.bodyValue = "";
    this.inputLabel = "";
    this.placeholder = "";
    this.submitLabel = "";
  }

  title(value) {
    this.titleValue = value;
    return this;
  }

  label(value) {
    this.bodyValue = value;
    return this;
  }

  textField(label, placeholder) {
    this.inputLabel = label;
    this.placeholder = placeholder;
    return this;
  }

  submitButton(value) {
    this.submitLabel = value;
    return this;
  }

  async show(player) {
    this.player = player;
    return this.response;
  }
}

class MockActionForm {
  title(value) {
    this.titleValue = value;
    return this;
  }

  body(value) {
    this.bodyValue = value;
    return this;
  }

  button(value) {
    return this;
  }

  async show() {
    return {
      canceled: true
    };
  }
}

class MockFactory {
  constructor(response) {
    this.modal = new MockModalForm(response);
  }

  createActionForm() {
    return new MockActionForm();
  }

  createModalForm() {
    return this.modal;
  }
}

const definition = {
  title: "LUMI | Chat",
  body: "Chat history",
  buttons: [],
  textInput: {
    label: "Message",
    placeholder: "Ask LUMI anything...",
    submitLabel: "Send"
  }
};

test("adapter displays a text input and returns submitted text", async () => {
  const factory = new MockFactory({
    canceled: false,
    formValues: ["Hello LUMI"]
  });

  const adapter = new MinecraftUIDialogAdapter(factory);
  const player = { name: "Tester" };

  const result = await adapter.show(
    player,
    definition
  );

  assert.equal(factory.modal.titleValue, "LUMI | Chat");
  assert.equal(factory.modal.bodyValue, "Chat history");
  assert.equal(factory.modal.inputLabel, "Message");
  assert.equal(
    factory.modal.placeholder,
    "Ask LUMI anything..."
  );
  assert.equal(factory.modal.submitLabel, "Send");
  assert.equal(factory.modal.player, player);

  assert.deepEqual(result, {
    canceled: false,
    submitted: true,
    textValue: "Hello LUMI"
  });
});

test("adapter preserves canceled text input", async () => {
  const factory = new MockFactory({
    canceled: true
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  const result = await adapter.show(
    {},
    definition
  );

  assert.deepEqual(result, {
    canceled: true
  });
});

test("adapter safely handles missing text values", async () => {
  const factory = new MockFactory({
    canceled: false,
    formValues: []
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  const result = await adapter.show(
    {},
    definition
  );

  assert.deepEqual(result, {
    canceled: false,
    submitted: true,
    textValue: ""
  });
});
     
