
import test from "node:test";
import assert from "node:assert/strict";

import {
  MinecraftUIDialogAdapter
} from "../scripts/interface/minecraft-ui-adapter.js";

class MockModalForm {
  response = {
    canceled: false,
    formValues: ["Halo LUMI"]
  };

  titleValue = "";
  labelValue = "";
  textFieldValue = undefined;
  submitLabel = "";
  shownTo = undefined;

  title(value) {
    this.titleValue = value;
    return this;
  }

  label(value) {
    this.labelValue = value;
    return this;
  }

  textField(label, placeholder) {
    this.textFieldValue = { label, placeholder };
    return this;
  }

  submitButton(value) {
    this.submitLabel = value;
    return this;
  }

  async show(player) {
    this.shownTo = player;
    return this.response;
  }
}

function createAdapter(response) {
  const modal = new MockModalForm();

  if (response) {
    modal.response = response;
  }

  const adapter = new MinecraftUIDialogAdapter({
    createActionForm() {
      throw new Error("Action form should not be used.");
    },
    createModalForm() {
      return modal;
    }
  });

  return { adapter, modal };
}

const definition = {
  title: "LUMI | Chat",
  body: "Write your message.",
  buttons: [],
  textInput: {
    label: "Message",
    placeholder: "Type here...",
    submitLabel: "Send"
  }
};

test("modal adapter displays input and returns submitted text", async () => {
  const { adapter, modal } = createAdapter();
  const player = { name: "Tester" };

  const result = await adapter.show(player, definition);

  assert.equal(modal.titleValue, "LUMI | Chat");
  assert.equal(modal.labelValue, "Write your message.");
  assert.deepEqual(modal.textFieldValue, {
    label: "Message",
    placeholder: "Type here..."
  });
  assert.equal(modal.submitLabel, "Send");
  assert.equal(modal.shownTo, player);

  assert.deepEqual(result, {
    canceled: false,
    submitted: true,
    textValue: "Halo LUMI"
  });
});

test("modal adapter preserves canceled response", async () => {
  const { adapter } = createAdapter({
    canceled: true
  });

  const result = await adapter.show({}, definition);

  assert.deepEqual(result, {
    canceled: true
  });
});

test("modal adapter safely handles non-string input", async () => {
  const { adapter } = createAdapter({
    canceled: false,
    formValues: [42]
  });

  const result = await adapter.show({}, definition);

  assert.deepEqual(result, {
    canceled: false,
    submitted: true,
    textValue: ""
  });
});

test("modal adapter rejects missing modal factory", async () => {
  const adapter = new MinecraftUIDialogAdapter({
    createActionForm() {
      throw new Error("Unexpected action form.");
    }
  });

  await assert.rejects(
    adapter.show({}, definition),
    /modal form factory is unavailable/i
  );
});
