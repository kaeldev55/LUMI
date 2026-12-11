
import test from "node:test";
import assert from "node:assert/strict";

import {
  MinecraftPlayerInteractionSource
} from "../scripts/interface/minecraft-interaction-source.js";

class MockChatSignal {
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

class MockScheduler {
  callbacks = [];

  run(callback) {
    this.callbacks.push(callback);
  }

  flush() {
    for (const callback of this.callbacks.splice(0)) {
      callback();
    }
  }
}

test("source captures the LUMI command", () => {
  const signal = new MockChatSignal();
  const scheduler = new MockScheduler();
  const received = [];

  const source = new MinecraftPlayerInteractionSource(
    signal,
    scheduler
  );

  source.subscribe(player => received.push(player));

  const player = { name: "Tester" };

  const event = {
    message: "!lumi",
    sender: player,
    cancel: false
  };

  signal.emit(event);

  assert.equal(event.cancel, true);
  assert.equal(received.length, 0);

  scheduler.flush();

  assert.deepEqual(received, [player]);
});

test("source ignores unrelated chat messages", () => {
  const signal = new MockChatSignal();
  const scheduler = new MockScheduler();
  const received = [];

  const source = new MinecraftPlayerInteractionSource(
    signal,
    scheduler
  );

  source.subscribe(player => received.push(player));

  const event = {
    message: "hello everyone",
    sender: { name: "Tester" },
    cancel: false
  };

  signal.emit(event);

  assert.equal(event.cancel, false);
  assert.equal(scheduler.callbacks.length, 0);
  assert.equal(received.length, 0);
});

test("source accepts command case-insensitively", () => {
  const signal = new MockChatSignal();
  const scheduler = new MockScheduler();
  const received = [];

  const source = new MinecraftPlayerInteractionSource(
    signal,
    scheduler
  );

  source.subscribe(player => received.push(player));

  signal.emit({
    message: "  !LUMI  ",
    sender: "player-1",
    cancel: false
  });

  scheduler.flush();

  assert.deepEqual(received, ["player-1"]);
});

test("source unsubscribes from chat events", () => {
  const signal = new MockChatSignal();
  const scheduler = new MockScheduler();

  const source = new MinecraftPlayerInteractionSource(
    signal,
    scheduler
  );

  const unsubscribe = source.subscribe(() => {});

  unsubscribe();

  assert.equal(signal.unsubscribed, true);
  assert.equal(signal.callback, undefined);
});
