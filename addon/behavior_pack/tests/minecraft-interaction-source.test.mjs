
import test from "node:test";
import assert from "node:assert/strict";

import {
  MinecraftPlayerInteractionSource
} from "../scripts/interface/minecraft-interaction-source.js";

class MockScriptEventSignal {
  callback = undefined;
  subscribeCount = 0;
  unsubscribeCount = 0;

  subscribe(callback) {
    this.callback = callback;
    this.subscribeCount++;
  }

  unsubscribe(callback) {
    if (this.callback === callback) {
      this.callback = undefined;
    }

    this.unsubscribeCount++;
  }

  emit(event) {
    this.callback?.(event);
  }
}

function createSource() {
  const signal = new MockScriptEventSignal();
  const source = new MinecraftPlayerInteractionSource(signal);

  return { signal, source };
}

test("source forwards lumi:open player events", () => {
  const { signal, source } = createSource();
  const received = [];

  source.subscribe(player => {
    received.push(player);
  });

  const player = {
    typeId: "minecraft:player"
  };

  signal.emit({
    id: "lumi:open",
    sourceEntity: player
  });

  assert.deepEqual(received, [player]);
});

test("source ignores unrelated script events", () => {
  const { signal, source } = createSource();
  const received = [];

  source.subscribe(player => {
    received.push(player);
  });

  signal.emit({
    id: "other:command",
    sourceEntity: {
      typeId: "minecraft:player"
    }
  });

  assert.equal(received.length, 0);
});

test("source ignores non-player entities", () => {
  const { signal, source } = createSource();
  const received = [];

  source.subscribe(player => {
    received.push(player);
  });

  signal.emit({
    id: "lumi:open",
    sourceEntity: {
      typeId: "minecraft:zombie"
    }
  });

  assert.equal(received.length, 0);
});

test("source ignores events without source entity", () => {
  const { signal, source } = createSource();
  const received = [];

  source.subscribe(player => {
    received.push(player);
  });

  signal.emit({
    id: "lumi:open"
  });

  assert.equal(received.length, 0);
});

test("source matches event IDs case-insensitively", () => {
  const { signal, source } = createSource();
  const received = [];

  source.subscribe(player => {
    received.push(player);
  });

  const player = {
    typeId: "minecraft:player"
  };

  signal.emit({
    id: "LUMI:OPEN",
    sourceEntity: player
  });

  assert.deepEqual(received, [player]);
});

test("source unsubscribe removes its event listener", () => {
  const { signal, source } = createSource();
  const received = [];

  const unsubscribe = source.subscribe(player => {
    received.push(player);
  });

  unsubscribe();

  signal.emit({
    id: "lumi:open",
    sourceEntity: {
      typeId: "minecraft:player"
    }
  });

  assert.equal(signal.subscribeCount, 1);
  assert.equal(signal.unsubscribeCount, 1);
  assert.equal(received.length, 0);
});
