
import test from "node:test";
import assert from "node:assert/strict";

import {
  InterfaceStateManager
} from "../scripts/interface/ui-state.js";

import {
  ChatStore
} from "../scripts/interface/chat-store.js";

test("Interface opens, navigates, and closes", () => {
  const ui = new InterfaceStateManager();

  assert.equal(ui.getSnapshot().isOpen, false);

  ui.open("chat");

  assert.equal(ui.getSnapshot().isOpen, true);
  assert.equal(ui.getSnapshot().activeScreen, "chat");

  ui.navigate("settings");

  assert.equal(ui.getSnapshot().activeScreen, "settings");

  ui.close();

  assert.equal(ui.getSnapshot().isOpen, false);
});

test("Interface rejects navigation while closed", () => {
  const ui = new InterfaceStateManager();

  assert.throws(
    () => ui.navigate("chat"),
    /interface is closed/
  );
});

test("Composer enforces its length limit", () => {
  const ui = new InterfaceStateManager();

  ui.setComposerText("Hello LUMI");

  assert.equal(
    ui.getSnapshot().composerText,
    "Hello LUMI"
  );

  assert.throws(
    () => ui.setComposerText("x".repeat(2001)),
    /maximum length/
  );
});

test("Floating button preferences are validated", () => {
  const ui = new InterfaceStateManager();

  ui.setFloatingButtonSize("large");
  ui.setFloatingButtonOpacity(0.65);
  ui.setFloatingButtonGlow(false);

  const preferences = ui.getSnapshot().preferences;

  assert.equal(preferences.floatingButtonSize, "large");
  assert.equal(preferences.floatingButtonOpacity, 0.65);
  assert.equal(preferences.floatingButtonGlow, false);

  assert.throws(
    () => ui.setFloatingButtonOpacity(2),
    /between 0.35 and 1/
  );
});

test("Floating button position respects lock state", () => {
  const ui = new InterfaceStateManager();

  ui.setFloatingButtonPosition({
    x: 0.4,
    y: 0.7
  });

  ui.setFloatingButtonLocked(true);

  assert.throws(
    () => ui.setFloatingButtonPosition({
      x: 0.2,
      y: 0.3
    }),
    /position is locked/
  );

  ui.setFloatingButtonLocked(false);
  ui.resetFloatingButtonPosition();

  assert.deepEqual(
    ui.getSnapshot().preferences.floatingButtonPosition,
    { x: 0.92, y: 0.5 }
  );
});

test("Interface snapshots cannot mutate internal preferences", () => {
  const ui = new InterfaceStateManager();

  const snapshot = ui.getSnapshot();

  snapshot.preferences.floatingButtonPosition.x = 0;

  assert.equal(
    ui.getSnapshot().preferences.floatingButtonPosition.x,
    0.92
  );
});

test("Chat store keeps messages in session memory", () => {
  const chat = new ChatStore();

  chat.addUserMessage("Hello");
  chat.addAssistantMessage("Hi!");

  const messages = chat.getMessages();

  assert.equal(messages.length, 2);
  assert.equal(messages[0].role, "user");
  assert.equal(messages[1].role, "assistant");
});

test("Chat store limits conversation history", () => {
  const chat = new ChatStore();

  for (let i = 0; i < 90; i++) {
    chat.addUserMessage(`Message ${i}`);
  }

  assert.equal(chat.getMessageCount(), 80);
  assert.equal(
    chat.getMessages()[0].text,
    "Message 10"
  );
});

test("Chat store returns defensive copies", () => {
  const chat = new ChatStore();

  chat.addUserMessage("Original");

  const messages = chat.getMessages();
  messages[0].text = "Changed";

  assert.equal(
    chat.getMessages()[0].text,
    "Original"
  );
});

test("Chat store rejects invalid messages", () => {
  const chat = new ChatStore();

  assert.throws(
    () => chat.addUserMessage(""),
    /cannot be empty/
  );

  assert.throws(
    () => chat.addUserMessage("x".repeat(2001)),
    /maximum length/
  );
});
