
import test from "node:test";
import assert from "node:assert/strict";

import {
  MinecraftPlayerInteractionSource
} from "../scripts/interface/minecraft-interaction-source.js";

class MockSignal {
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

test("source rejects invalid signal", () => {
  assert.throws(
    () => new MinecraftPlayerInteractionSource(null),
    /Invalid script event signal/
  );

  assert.throws(
    () => new MinecraftPlayerInteractionSource({}),
    /Invalid script event signal/
  );
});

test("source rejects empty command ID", () => {
  const signal = new MockSignal();

  assert.throws(
    () => new MinecraftPlayerInteractionSource(signal, ""),
    /Invalid script event command ID/
  );

  assert.throws(
    () => new MinecraftPlayerInteractionSource(signal, "   "),
    /Invalid script event command ID/
  );
});

test("source safely ignores malformed events", () => {
  const signal = new MockSignal();
  const source = new MinecraftPlayerInteractionSource(signal);
  const received = [];

  source.subscribe(player => received.push(player));

  signal.emit(null);
  signal.emit({});
  signal.emit({ id: 123 });
  signal.emit({ id: "lumi:open", sourceEntity: null });
  signal.emit({
    id: "lumi:open",
    sourceEntity: "not-an-entity"
  });

  assert.equal(received.length, 0);
});

test("source rejects non-function listeners", () => {
  const signal = new MockSignal();
  const source = new MinecraftPlayerInteractionSource(signal);

  assert.throws(
    () => source.subscribe(null),
    /listener must be a function/
  );

  assert.equal(signal.subscribeCount, 0);
});

test("source unsubscribe is idempotent", () => {
  const signal = new MockSignal();
  const source = new MinecraftPlayerInteractionSource(signal);

  const unsubscribe = source.subscribe(() => {});

  unsubscribe();
  unsubscribe();

  assert.equal(signal.subscribeCount, 1);
  assert.equal(signal.unsubscribeCount, 1);
});
