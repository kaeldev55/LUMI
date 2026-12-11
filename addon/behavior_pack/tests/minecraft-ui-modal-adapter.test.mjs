import test from "node:test";
import assert from "node:assert/strict";

import {
  MinecraftUIDialogAdapter
} from "../scripts/interface/minecraft-ui-adapter.js";

class MockModalForm {
  constructor(response) {
    this.response = response;
    this.titleValue = "";
    this.labelValue = "";
    this.textFieldValue = undefined;
    this.submitButtonValue = "";
    this.shownTo = undefined;
  }

  title(value) {
    this.titleValue = value;
    return this;
  }

  label(value) {
    this.labelValue = value;
    return this;
  }

  textField(label, placeholder) {
    this.textFieldValue = {
      label,
      placeholder
    };

    return this;
  }

  submitButton(value) {
    this.submitButtonValue = value;
    return this;
  }

  async show(player) {
    this.shownTo = player;
    return this.response;
  }
}

class MockUIFactory {
  constructor(response) {
    this.response = response;
    this.modalForm = undefined;
    this.actionFormCreated = 0;
  }

  createActionForm() {
    this.actionFormCreated++;
    throw new Error("Action form should not be created.");
  }

  createModalForm() {
    this.modalForm = new MockModalForm(
      this.response
    );

    return this.modalForm;
  }
}

const definition = {
  title: "LUMI | Chat",
  body: "Enter your message.",
  buttons: [],
  textInput: {
    label: "Message",
    placeholder: "Ask LUMI anything...",
    submitLabel: "Send"
  }
};

test("adapter creates a modal text input", async () => {
  const factory = new MockUIFactory({
    canceled: false,
    formValues: ["Hello LUMI!"]
  });

  const adapter = new MinecraftUIDialogAdapter(factory);
  const player = {
    name: "Tester"
  };

  const result = await adapter.show(
    player,
    definition
  );

  assert.equal(
    factory.modalForm.titleValue,
    "LUMI | Chat"
  );

  assert.equal(
    factory.modalForm.labelValue,
    "Enter your message."
  );

  assert.deepEqual(
    factory.modalForm.textFieldValue,
    {
      label: "Message",
      placeholder: "Ask LUMI anything..."
    }
  );

  assert.equal(
    factory.modalForm.submitButtonValue,
    "Send"
  );

  assert.equal(
    factory.modalForm.shownTo,
    player
  );

  assert.deepEqual(result, {
    canceled: false,
    submitted: true,
    textValue: "Hello LUMI!"
  });

  assert.equal(factory.actionFormCreated, 0);
});

test("adapter preserves canceled modal responses", async () => {
  const factory = new MockUIFactory({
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

test("adapter handles missing modal input value", async () => {
  const factory = new MockUIFactory({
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

test("adapter rejects invalid modal input definitions", async () => {
  const factory = new MockUIFactory({});
  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    adapter.show({}, {
      title: "LUMI",
      body: "Test",
      buttons: [],
      textInput: {
        label: "",
        placeholder: "Type here",
        submitLabel: "Send"
      }
    }),
    /invalid minecraft text input definition/i
  );

  assert.equal(factory.modalForm, undefined);
});
