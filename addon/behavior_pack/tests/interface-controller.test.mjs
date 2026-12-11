
import test from "node:test";
import assert from "node:assert/strict";

import {
  InterfaceController
} from "../scripts/interface/interface-controller.js";

test("Controller opens and navigates the interface", () => {
  const controller = new InterfaceController();

  controller.open();

  assert.equal(
    controller.getViewModel().snapshot.isOpen,
    true
  );

  controller.navigate("settings");

  assert.equal(
    controller.getViewModel().snapshot.activeScreen,
    "settings"
  );
});

test("Controller sends a user message and clears composer", () => {
  const controller = new InterfaceController();

  controller.open("home");
  controller.setComposerText("  Hello LUMI  ");

  const message = controller.sendMessage();
  const view = controller.getViewModel();

  assert.equal(message.role, "user");
  assert.equal(message.text, "Hello LUMI");
  assert.equal(view.messageCount, 1);
  assert.equal(view.snapshot.composerText, "");
  assert.equal(view.snapshot.activeScreen, "chat");
});

test("Controller rejects empty messages", () => {
  const controller = new InterfaceController();

  controller.open("chat");
  controller.setComposerText("   ");

  assert.throws(
    () => controller.sendMessage(),
    /empty message/
  );
});

test("Controller rejects sending while closed", () => {
  const controller = new InterfaceController();

  controller.setComposerText("Hello");

  assert.throws(
    () => controller.sendMessage(),
    /interface is closed/
  );

  assert.equal(
    controller.getViewModel().messageCount,
    0
  );
});

test("Controller exposes assistant and system messages", () => {
  const controller = new InterfaceController();

  controller.addAssistantMessage("Hello!");
  controller.addSystemMessage("Connected locally.");

  const messages = controller.getMessages();

  assert.equal(messages.length, 2);
  assert.equal(messages[0].role, "assistant");
  assert.equal(messages[1].role, "system");
});

test("Controller clears chat history", () => {
  const controller = new InterfaceController();

  controller.addAssistantMessage("Test message");
  controller.clearChat();

  assert.equal(
    controller.getViewModel().messageCount,
    0
  );
});

test("View model reports whether a message can be sent", () => {
  const controller = new InterfaceController();

  assert.equal(
    controller.getViewModel().canSendMessage,
    false
  );

  controller.open("chat");
  controller.setComposerText("Hi");

  assert.equal(
    controller.getViewModel().canSendMessage,
    true
  );
});

test("View model returns independent message data", () => {
  const controller = new InterfaceController();

  controller.open("chat");
  controller.setComposerText("Original");
  controller.sendMessage();

  const view = controller.getViewModel();
  view.messages[0].text = "Changed";

  assert.equal(
    controller.getMessages()[0].text,
    "Original"
  );
});
