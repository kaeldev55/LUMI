
import test from "node:test";
import assert from "node:assert/strict";

import {
  MinecraftUIDialogAdapter
} from "../scripts/interface/minecraft-ui-adapter.js";

class MockActionForm {
  constructor(response = {
    canceled: false,
    selection: 0
  }) {
    this.response = response;
    this.titleValue = "";
    this.bodyValue = "";
    this.buttons = [];
    this.shownTo = undefined;
  }

  title(value) {
    this.titleValue = value;
    return this;
  }

  body(value) {
    this.bodyValue = value;
    return this;
  }

  button(value) {
    this.buttons.push(value);
    return this;
  }

  async show(player) {
    this.shownTo = player;
    return this.response;
  }
}

class MockMinecraftUIFactory {
  constructor(response) {
    this.form = new MockActionForm(response);
    this.created = 0;
  }

  createActionForm() {
    this.created++;
    return this.form;
  }
}

const definition = {
  title: "LUMI",
  body: "Choose a section.",
  buttons: [
    "Chat",
    "World",
    "Settings"
  ]
};

test("adapter creates and displays an action form", async () => {
  const factory = new MockMinecraftUIFactory({
    canceled: false,
    selection: 1
  });

  const adapter = new MinecraftUIDialogAdapter(factory);
  const player = { name: "TestPlayer" };

  const result = await adapter.show(player, definition);

  assert.equal(factory.created, 1);
  assert.equal(factory.form.titleValue, "LUMI");
  assert.equal(factory.form.bodyValue, "Choose a section.");
  assert.deepEqual(factory.form.buttons, [
    "Chat",
    "World",
    "Settings"
  ]);
  assert.equal(factory.form.shownTo, player);

  assert.deepEqual(result, {
    canceled: false,
    selection: 1
  });
});

test("adapter preserves canceled responses", async () => {
  const factory = new MockMinecraftUIFactory({
    canceled: true
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  const result = await adapter.show(
    { name: "TestPlayer" },
    definition
  );

  assert.deepEqual(result, {
    canceled: true
  });
});

test("adapter rejects an undefined selection", async () => {
  const factory = new MockMinecraftUIFactory({
    canceled: false
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    adapter.show({}, definition),
    /invalid selection/i
  );
});

test("adapter rejects an out-of-range selection", async () => {
  const factory = new MockMinecraftUIFactory({
    canceled: false,
    selection: 5
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    adapter.show({}, definition),
    /invalid selection/i
  );
});

test("adapter rejects a negative selection", async () => {
  const factory = new MockMinecraftUIFactory({
    canceled: false,
    selection: -1
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    adapter.show({}, definition),
    /invalid selection/i
  );
});

test("adapter rejects an empty button list", async () => {
  const factory = new MockMinecraftUIFactory();
  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    adapter.show({}, {
      title: "LUMI",
      body: "Invalid form",
      buttons: []
    }),
    /invalid minecraft dialog definition/i
  );

  assert.equal(factory.created, 0);
});

test("adapter rejects empty button labels", async () => {
  const factory = new MockMinecraftUIFactory();
  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    adapter.show({}, {
      title: "LUMI",
      body: "Invalid form",
      buttons: ["Chat", "   "]
    }),
    /non-empty strings/i
  );

  assert.equal(factory.created, 0);
});

test("adapter propagates form display errors", async () => {
  const factory = new MockMinecraftUIFactory();

  factory.form.show = async () => {
    throw new Error("Form display failed.");
  };

  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    adapter.show({}, definition),
    /Form display failed/
  );
});
