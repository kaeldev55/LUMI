
import test from "node:test";
import assert from "node:assert/strict";

import {
  MinecraftUIDialogAdapter
} from "../scripts/interface/minecraft-ui-adapter.js";

function createMockFactory(response) {
  const captured = {
    title: "",
    body: "",
    buttons: [],
    player: null
  };

  const form = {
    title(value) {
      captured.title = value;
      return this;
    },

    body(value) {
      captured.body = value;
      return this;
    },

    button(value) {
      captured.buttons.push(value);
      return this;
    },

    async show(player) {
      captured.player = player;
      return response;
    }
  };

  return {
    captured,

    createActionForm() {
      return form;
    }
  };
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

test("Adapter implements the dialog presenter contract", () => {
  const factory = createMockFactory({
    canceled: false,
    selection: 1
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  assert.equal(typeof adapter.show, "function");
});

test("Adapter builds a form using the supplied definition", async () => {
  const factory = createMockFactory({
    canceled: false,
    selection: 0
  });

  const adapter = new MinecraftUIDialogAdapter(factory);
  const player = { id: "test-player" };

  await adapter.show(player, definition);

  assert.equal(factory.captured.title, "LUMI");
  assert.equal(
    factory.captured.body,
    "Choose a section."
  );

  assert.deepEqual(
    factory.captured.buttons,
    ["Chat", "World", "Settings"]
  );

  assert.equal(factory.captured.player, player);
});

test("Adapter returns a valid selection", async () => {
  const factory = createMockFactory({
    canceled: false,
    selection: 2
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  const result = await adapter.show(
    {},
    definition
  );

  assert.deepEqual(result, {
    canceled: false,
    selection: 2
  });
});

test("Adapter preserves canceled responses", async () => {
  const factory = createMockFactory({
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

test("Adapter rejects an out-of-range selection", async () => {
  const factory = createMockFactory({
    canceled: false,
    selection: 5
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    () => adapter.show({}, definition),
    /invalid selection/
  );
});

test("Adapter rejects a missing selection", async () => {
  const factory = createMockFactory({
    canceled: false
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    () => adapter.show({}, definition),
    /invalid selection/
  );
});

test("Adapter rejects an invalid dialog definition", async () => {
  const factory = createMockFactory({
    canceled: false,
    selection: 0
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    () => adapter.show({}, {
      title: "LUMI",
      body: "Invalid",
      buttons: []
    }),
    /Invalid Minecraft dialog definition/
  );
});

test("Adapter rejects empty button labels", async () => {
  const factory = createMockFactory({
    canceled: false,
    selection: 0
  });

  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    () => adapter.show({}, {
      title: "LUMI",
      body: "Invalid button",
      buttons: ["Chat", "  "]
    }),
    /non-empty strings/
  );
});

test("Adapter propagates form errors", async () => {
  const factory = {
    createActionForm() {
      return {
        title() {
          return this;
        },

        body() {
          return this;
        },

        button() {
          return this;
        },

        async show() {
          throw new Error("Form unavailable");
        }
      };
    }
  };

  const adapter = new MinecraftUIDialogAdapter(factory);

  await assert.rejects(
    () => adapter.show({}, definition),
    /Form unavailable/
  );
});
