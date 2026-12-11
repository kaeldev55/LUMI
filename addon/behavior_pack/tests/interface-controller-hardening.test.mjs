
import test from "node:test";
import assert from "node:assert/strict";

import {
  InterfaceController
} from "../scripts/interface/interface-controller.js";

test("controller exposes floating button preferences", () => {
  const controller = new InterfaceController();

  controller.setFloatingButtonVisible(false);
  controller.setFloatingButtonSize("large");
  controller.setFloatingButtonOpacity(0.65);
  controller.setFloatingButtonGlow(false);

  const preferences =
    controller.getViewModel().snapshot.preferences;

  assert.equal(preferences.floatingButtonVisible, false);
  assert.equal(preferences.floatingButtonSize, "large");
  assert.equal(preferences.floatingButtonOpacity, 0.65);
  assert.equal(preferences.floatingButtonGlow, false);
});

test("controller exposes floating button position controls", () => {
  const controller = new InterfaceController();

  controller.setFloatingButtonPosition({
    x: 0.4,
    y: 0.6
  });

  assert.deepEqual(
    controller.getViewModel().snapshot.preferences.floatingButtonPosition,
    { x: 0.4, y: 0.6 }
  );

  controller.resetFloatingButtonPosition();

  assert.deepEqual(
    controller.getViewModel().snapshot.preferences.floatingButtonPosition,
    { x: 0.92, y: 0.5 }
  );
});

test("controller rejects invalid preference values", () => {
  const controller = new InterfaceController();

  assert.throws(
    () => controller.setFloatingButtonVisible("false"),
    /must be a boolean/
  );

  assert.throws(
    () => controller.setFloatingButtonSize("huge"),
    /Invalid floating button size/
  );

  assert.throws(
    () => controller.setFloatingButtonOpacity(2),
    /between 0.35 and 1/
  );

  assert.throws(
    () => controller.setFloatingButtonPosition(null),
    /Position/
  );
});

test("controller respects floating button position lock", () => {
  const controller = new InterfaceController();

  controller.setFloatingButtonLocked(true);

  assert.throws(
    () => controller.setFloatingButtonPosition({
      x: 0.3,
      y: 0.7
    }),
    /position is locked/
  );

  assert.throws(
    () => controller.resetFloatingButtonPosition(),
    /position is locked/
  );

  controller.setFloatingButtonLocked(false);

  controller.setFloatingButtonPosition({
    x: 0.3,
    y: 0.7
  });

  assert.deepEqual(
    controller.getViewModel().snapshot.preferences.floatingButtonPosition,
    { x: 0.3, y: 0.7 }
  );
});

test("controller can clear composer without sending", () => {
  const controller = new InterfaceController();

  controller.open("chat");
  controller.setComposerText("Draft message");
  controller.clearComposer();

  const view = controller.getViewModel();

  assert.equal(view.snapshot.composerText, "");
  assert.equal(view.canSendMessage, false);
  assert.equal(view.messageCount, 0);
});

test("controller reset settings restores default preferences", () => {
  const controller = new InterfaceController();

  controller.setFloatingButtonVisible(false);
  controller.setFloatingButtonOpacity(0.5);
  controller.setSystemNotifications(false);
  controller.setActionConfirmations(false);

  controller.resetSettings();

  const preferences =
    controller.getViewModel().snapshot.preferences;

  assert.equal(preferences.floatingButtonVisible, true);
  assert.equal(preferences.floatingButtonOpacity, 1);
  assert.equal(preferences.systemNotifications, true);
  assert.equal(preferences.actionConfirmations, true);
});
