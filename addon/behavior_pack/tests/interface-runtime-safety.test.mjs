
import test from "node:test";
import assert from "node:assert/strict";

import {
  InterfaceRuntime
} from "../scripts/interface/interface-runtime.js";

class MockSource {
  listener = undefined;
  subscribeCount = 0;
  unsubscribeCount = 0;
  shouldThrow = false;
  emitDuringSubscribe = undefined;

  subscribe(listener) {
    this.subscribeCount++;

    if (this.shouldThrow) {
      throw new Error("Subscription failed.");
    }

    this.listener = listener;

    if (this.emitDuringSubscribe) {
      listener(this.emitDuringSubscribe);
    }

    return () => {
      this.unsubscribeCount++;
      this.listener = undefined;
    };
  }

  emit(player) {
    this.listener?.(player);
  }
}

class MockRenderer {
  calls = [];
  result = {
    status: "closed",
    finalScreen: "home",
    transitions: 1
  };
  pending = undefined;
  shouldThrow = false;

  async render(player) {
    this.calls.push(player);

    if (this.shouldThrow) {
      throw new Error("Render failed.");
    }

    if (this.pending) {
      return this.pending;
    }

    return this.result;
  }
}

function createRuntime() {
  const source = new MockSource();
  const renderer = new MockRenderer();

  const runtime = new InterfaceRuntime(
    renderer,
    source
  );

  return { source, renderer, runtime };
}

test("runtime accepts synchronous events during subscription", async () => {
  const { source, renderer, runtime } = createRuntime();
  const player = { id: "player-1" };

  source.emitDuringSubscribe = player;

  assert.equal(runtime.start(), true);

  await new Promise(resolve => setImmediate(resolve));

  assert.deepEqual(renderer.calls, [player]);
  assert.equal(
    runtime.getSnapshot().completedInteractions,
    1
  );
});

test("runtime ignores captured callbacks after stopping", async () => {
  const { source, renderer, runtime } = createRuntime();

  runtime.start();

  const capturedListener = source.listener;

  runtime.stop();

  capturedListener({ id: "late-player" });

  await new Promise(resolve => setImmediate(resolve));

  assert.equal(renderer.calls.length, 0);
  assert.equal(
    runtime.getSnapshot().state,
    "stopped"
  );
});

test("runtime rejects primitive player values", async () => {
  const { renderer, runtime } = createRuntime();

  runtime.start();

  for (const player of [
    "player",
    123,
    true,
    undefined,
    null
  ]) {
    assert.equal(
      await runtime.handleInteraction(player),
      undefined
    );
  }

  assert.equal(renderer.calls.length, 0);
});

test("runtime counts thrown renderer errors", async () => {
  const { renderer, runtime } = createRuntime();

  renderer.shouldThrow = true;
  runtime.start();

  const result = await runtime.handleInteraction({
    id: "player-1"
  });

  assert.equal(result, undefined);

  const snapshot = runtime.getSnapshot();

  assert.equal(snapshot.totalInteractions, 1);
  assert.equal(snapshot.failedInteractions, 1);
  assert.equal(snapshot.completedInteractions, 0);
  assert.equal(snapshot.activeInteractions, 0);
});

test("runtime cannot restart after being stopped", () => {
  const { source, runtime } = createRuntime();

  runtime.start();
  runtime.stop();

  assert.equal(runtime.start(), false);
  assert.equal(source.subscribeCount, 1);
  assert.equal(
    runtime.getSnapshot().state,
    "stopped"
  );
});

test("runtime recovers active interaction tracking after failure", async () => {
  const { renderer, runtime } = createRuntime();

  renderer.shouldThrow = true;
  runtime.start();

  const player = { id: "player-1" };

  await runtime.handleInteraction(player);

  assert.equal(
    runtime.getSnapshot().activeInteractions,
    0
  );

  renderer.shouldThrow = false;

  await runtime.handleInteraction(player);

  assert.equal(
    runtime.getSnapshot().completedInteractions,
    1
  );
});
