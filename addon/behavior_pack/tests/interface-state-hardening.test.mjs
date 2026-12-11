
import test from "node:test";
import assert from "node:assert/strict";

import {
  InterfaceStateManager
} from "../scripts/interface/ui-state.js";

test("boolean preferences reject non-boolean values", () => {
  const state = new InterfaceStateManager();

  assert.throws(
    () => state.setFloatingButtonVisible("yes"),
    /must be a boolean/
  );

  assert.throws(
    () => state.setFloatingButtonLocked(1),
    /must be a boolean/
  );

  assert.throws(
    () => state.setFloatingButtonGlow(null),
    /must be a boolean/
  );

  assert.throws(
    () => state.setSystemNotifications("true"),
    /must be a boolean/
  );

  assert.throws(
    () => state.setActionConfirmations(0),
    /must be a boolean/
  );
});

test("invalid opacity values are rejected", () => {
  const state = new InterfaceStateManager();

  for (const value of [
    -1,
    0,
    0.2,
    1.1,
    NaN,
    Infinity,
    "0.5",
    null
  ]) {
    assert.throws(
      () => state.setFloatingButtonOpacity(value),
      /between 0.35 and 1/
    );
  }
});

test("valid opacity boundaries are accepted", () => {
  const state = new InterfaceStateManager();

  state.setFloatingButtonOpacity(0.35);

  assert.equal(
    state.getSnapshot().preferences.floatingButtonOpacity,
    0.35
  );

  state.setFloatingButtonOpacity(1);

  assert.equal(
    state.getSnapshot().preferences.floatingButtonOpacity,
    1
  );
});

test("invalid position objects are rejected safely", () => {
  const state = new InterfaceStateManager();

  for (const position of [
    null,
    undefined,
    "0.5,0.5",
    {},
    { x: 0.5 },
    { y: 0.5 },
    { x: NaN, y: 0.5 },
    { x: 0.5, y: Infinity },
    { x: -0.1, y: 0.5 },
    { x: 0.5, y: 1.1 }
  ]) {
    assert.throws(
      () => state.setFloatingButtonPosition(position),
      /Position/
    );
  }
});

test("valid normalized positions are accepted", () => {
  const state = new InterfaceStateManager();

  state.setFloatingButtonPosition({
    x: 0,
    y: 1
  });

  assert.deepEqual(
    state.getSnapshot().preferences.floatingButtonPosition,
    { x: 0, y: 1 }
  );
});

test("locked position cannot be reset", () => {
  const state = new InterfaceStateManager();

  state.setFloatingButtonPosition({
    x: 0.4,
    y: 0.6
  });

  state.setFloatingButtonLocked(true);

  assert.throws(
    () => state.resetFloatingButtonPosition(),
    /position is locked/
  );

  assert.deepEqual(
    state.getSnapshot().preferences.floatingButtonPosition,
    { x: 0.4, y: 0.6 }
  );
});

test("unlocking allows position reset", () => {
  const state = new InterfaceStateManager();

  state.setFloatingButtonLocked(true);
  state.setFloatingButtonLocked(false);
  state.resetFloatingButtonPosition();

  assert.deepEqual(
    state.getSnapshot().preferences.floatingButtonPosition,
    { x: 0.92, y: 0.5 }
  );
});

test("invalid setters do not mutate state revision", () => {
  const state = new InterfaceStateManager();
  const initialRevision = state.getSnapshot().revision;

  assert.throws(
    () => state.setSystemNotifications("invalid")
  );

  assert.throws(
    () => state.setFloatingButtonPosition(null)
  );

  assert.equal(
    state.getSnapshot().revision,
    initialRevision
  );
});

test("snapshots remain defensive after invalid updates", () => {
  const state = new InterfaceStateManager();

  const snapshot = state.getSnapshot();
  snapshot.preferences.floatingButtonPosition.x = 0;

  assert.equal(
    state.getSnapshot().preferences.floatingButtonPosition.x,
    0.92
  );
});
