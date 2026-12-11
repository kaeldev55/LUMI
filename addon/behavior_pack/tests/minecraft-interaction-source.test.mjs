
import test from "node:test";
import assert from "node:assert/strict";

import {
  MinecraftPlayerInteractionSource
} from "../scripts/interface/minecraft-interaction-source.js";

class MockScriptEventSignal {
  callback = undefined;
  unsubscribed = false;

  subscribe(callback) {
    this.callback = callback;
    return callback;
  }

  unsubscribe(callback) {
    if (this.callback === callback) {
      this.unsubscribed = true;
      this.callback = undefined;
    }
  }

  emit(event) {
    this.callback?.(event);
  }
}

test("source captures the LUMI script event", () => {
  const signal = new MockScriptEventSignal();
  const received = [];

  const source = new MinecraftPlayerInteractionSource(
    signal
  );

  source.subscribe(player => received.push(player));

  const player = {
    typeId: "minecraft:player",
    name: "Tester"
  };

  signal.emit({
    id: "lumi:open",
    sourceEntity: player
  });

  assert.deepEqual(received, [player]);
});

test("source ignores unrelated script events", () => {
  const signal = new MockScriptEventSignal();
  const received = [];

  const source = new MinecraftPlayerInteractionSource(
    signal
  );

  source.subscribe(player => received.push(player));

  signal.emit({
    id: "other:command",
    sourceEntity: {
      typeId: "minecraft:player"
    }
  });

  assert.equal(received.length, 0);
});

test("source ignores non-player event sources", () => {
  const signal = new MockScriptEventSignal();
  const received = [];

  const source = new MinecraftPlayerInteractionSource(
    signal
  );

  source.subscribe(player => received.push(player));

  signal.emit({
    id: "lumi:open",
    sourceEntity: {
      typeId: "minecraft:zombie"
    }
  });

  assert.equal(received.length, 0);
});

test("source ignores events without an entity", () => {
  const signal = new MockScriptEventSignal();
  const received = [];

  const source = new MinecraftPlayerInteractionSource(
    signal
  );

  source.subscribe(player => received.push(player));

  signal.emit({
    id: "lumi:open"
  });

  assert.equal(received.length, 0);
});

test("source unsubscribes correctly", () => {
  const signal = new MockScriptEventSignal();

  const source = new MinecraftPlayerInteractionSource(
    signal
  );

  const unsubscribe = source.subscribe(() => {});

  unsubscribe();

  assert.equal(signal.unsubscribed, true);
  assert.equal(signal.callback, undefined);
});
