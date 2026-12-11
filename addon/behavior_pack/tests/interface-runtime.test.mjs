
import test from "node:test";
import assert from "node:assert/strict";

import {
  InterfaceRuntime
} from "../scripts/interface/interface-runtime.js";

class MockInteractionSource {
  listener = undefined;
  subscribeCount = 0;
  unsubscribeCount = 0;
  shouldThrow = false;

  subscribe(listener) {
    if (this.shouldThrow) {
      throw new Error("Subscription failed.");
    }

    this.subscribeCount++;
    this.listener = listener;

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

  async render(player) {
    this.calls.push(player);

    if (this.pending) {
      return this.pending;
    }

    return this.result;
  }
}

function createRuntime() {
  const source = new MockInteractionSource();
  const renderer = new MockRenderer();

  const runtime = new InterfaceRuntime(
    renderer,
    source
  );

  return {
    source,
    renderer,
    runtime
  };
}

test("runtime starts and subscribes once", () => {
  const { source, runtime } = createRuntime();

  assert.equal(runtime.start(), true);
  assert.equal(runtime.start(), false);
  assert.equal(source.subscribeCount, 1);

  assert.equal(
    runtime.getSnapshot().state,
    "running"
  );
});

test("runtime stops and unsubscribes", () => {
  const { source, runtime } = createRuntime();

  runtime.start();

  assert.equal(runtime.stop(), true);
  assert.equal(runtime.stop(), false);
  assert.equal(source.unsubscribeCount, 1);

  assert.equal(
    runtime.getSnapshot().state,
    "stopped"
  );
});

test("runtime does not handle interactions before start", async () => {
  const { renderer, runtime } = createRuntime();

  const result = await runtime.handleInteraction({
    id: 1
  });

  assert.equal(result, undefined);
  assert.equal(renderer.calls.length, 0);
});

test("runtime forwards player interactions to renderer", async () => {
  const { renderer, runtime } = createRuntime();
  const player = { id: 1 };

  runtime.start();

  const result = await runtime.handleInteraction(player);

  assert.deepEqual(renderer.calls, [player]);
  assert.equal(result.status, "closed");

  const snapshot = runtime.getSnapshot();

  assert.equal(snapshot.totalInteractions, 1);
  assert.equal(snapshot.completedInteractions, 1);
  assert.equal(snapshot.failedInteractions, 0);
  assert.equal(snapshot.activeInteractions, 0);
});

test("runtime ignores duplicate interaction for the same active player", async () => {
  const { renderer, runtime } = createRuntime();

  let resolveRender;

  renderer.pending = new Promise(resolve => {
    resolveRender = resolve;
  });

  const player = { id: 1 };

  runtime.start();

  const first = runtime.handleInteraction(player);
  const second = await runtime.handleInteraction(player);

  assert.equal(second, undefined);
  assert.equal(renderer.calls.length, 1);
  assert.equal(
    runtime.getSnapshot().activeInteractions,
    1
  );

  resolveRender({
    status: "closed",
    finalScreen: "home",
    transitions: 1
  });

  await first;

  assert.equal(
    runtime.getSnapshot().activeInteractions,
    0
  );
});

test("runtime counts renderer failures", async () => {
  const { renderer, runtime } = createRuntime();

  renderer.result = {
    status: "failed",
    finalScreen: "home",
    transitions: 0,
    error: "Display failed."
  };

  runtime.start();

  await runtime.handleInteraction({
    id: 1
  });

  const snapshot = runtime.getSnapshot();

  assert.equal(snapshot.failedInteractions, 1);
  assert.equal(snapshot.completedInteractions, 0);
});

test("runtime safely handles subscription failure", () => {
  const { source, runtime } = createRuntime();

  source.shouldThrow = true;

  assert.equal(runtime.start(), false);

  assert.equal(
    runtime.getSnapshot().state,
    "idle"
  );
});

test("runtime rejects null player interactions", async () => {
  const { renderer, runtime } = createRuntime();

  runtime.start();

  assert.equal(
    await runtime.handleInteraction(null),
    undefined
  );

  assert.equal(renderer.calls.length, 0);
});
