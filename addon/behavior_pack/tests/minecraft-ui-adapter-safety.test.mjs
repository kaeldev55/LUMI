
import test from "node:test";
import assert from "node:assert/strict";

import {
  MinecraftUIDialogAdapter
} from "../scripts/interface/minecraft-ui-adapter.js";

class ActionForm {
  response = {
    canceled: false,
    selection: 0
  };

  title(value) {
    return this;
  }

  body(value) {
    return this;
  }

  button(value) {
    return this;
  }

  async show(player) {
    return this.response;
  }
}

class ModalForm {
  response = {
    canceled: false,
    formValues: ["Hello"]
  };

  title(value) {
    return this;
  }

  label(value) {
    return this;
  }

  textField(label, placeholder) {
    return this;
  }

  submitButton(value) {
    return this;
  }

  async show(player) {
    return this.response;
  }
}

function createActionAdapter() {
  const form = new ActionForm();

  const adapter = new MinecraftUIDialogAdapter({
    createActionForm() {
      return form;
    }
  });

  return { adapter, form };
}

function createModalAdapter() {
  const form = new ModalForm();

  const adapter = new MinecraftUIDialogAdapter({
    createActionForm() {
      return new ActionForm();
    },
    createModalForm() {
      return form;
    }
  });

  return { adapter, form };
}

const actionDefinition = {
  title: "LUMI",
  body: "Choose a section.",
  buttons: ["Chat", "World"]
};

const modalDefinition = {
  title: "LUMI Chat",
  body: "Write a message.",
  buttons: [],
  textInput: {
    label: "Message",
    placeholder: "Type here",
    submitLabel: "Send"
  }
};

test("adapter rejects invalid factory", () => {
  assert.throws(
    () => new MinecraftUIDialogAdapter(null),
    /action form factory is required/
  );

  assert.throws(
    () => new MinecraftUIDialogAdapter({}),
    /action form factory is required/
  );

  assert.throws(
    () => new MinecraftUIDialogAdapter({
      createActionForm() {
        return new ActionForm();
      },
      createModalForm: true
    }),
    /modal form factory must be a function/
  );
});

test("adapter rejects invalid player", async () => {
  const { adapter } = createActionAdapter();

  await assert.rejects(
    adapter.show(null, actionDefinition),
    /Invalid Minecraft player/
  );

  await assert.rejects(
    adapter.show("player", actionDefinition),
    /Invalid Minecraft player/
  );
});

test("action adapter rejects malformed response", async () => {
  const { adapter, form } = createActionAdapter();

  form.response = null;

  await assert.rejects(
    adapter.show({}, actionDefinition),
    /invalid action form response/
  );

  form.response = {
    canceled: "false",
    selection: 0
  };

  await assert.rejects(
    adapter.show({}, actionDefinition),
    /invalid action form response/
  );
});

test("modal adapter rejects malformed response", async () => {
  const { adapter, form } = createModalAdapter();

  form.response = null;

  await assert.rejects(
    adapter.show({}, modalDefinition),
    /invalid modal form response/
  );

  form.response = {
    canceled: "false",
    formValues: ["Hello"]
  };

  await assert.rejects(
    adapter.show({}, modalDefinition),
    /invalid modal form response/
  );
});

test("modal adapter rejects missing form values", async () => {
  const { adapter, form } = createModalAdapter();

  form.response = {
    canceled: false
  };

  await assert.rejects(
    adapter.show({}, modalDefinition),
    /invalid modal form values/
  );
});

test("modal adapter accepts valid empty string", async () => {
  const { adapter, form } = createModalAdapter();

  form.response = {
    canceled: false,
    formValues: [""]
  };

  const result = await adapter.show({}, modalDefinition);

  assert.deepEqual(result, {
    canceled: false,
    submitted: true,
    textValue: ""
  });
});

test("canceled modal does not require form values", async () => {
  const { adapter, form } = createModalAdapter();

  form.response = {
    canceled: true
  };

  const result = await adapter.show({}, modalDefinition);

  assert.deepEqual(result, {
    canceled: true
  });
});
