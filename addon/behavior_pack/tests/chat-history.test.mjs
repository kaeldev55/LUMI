
import test from "node:test";
import assert from "node:assert/strict";

import {
  ChatStore
} from "../scripts/interface/chat-store.js";

test("Chat messages receive unique sequential IDs", () => {
  const chat = new ChatStore();

  const first = chat.addUserMessage("Hello");
  const second = chat.addAssistantMessage("Hi");

  assert.equal(first.id, "message-1");
  assert.equal(second.id, "message-2");
});

test("Clearing history does not reuse previous message IDs", () => {
  const chat = new ChatStore();

  const first = chat.addUserMessage("First");

  chat.clear();

  const second = chat.addUserMessage("Second");

  assert.equal(first.id, "message-1");
  assert.equal(second.id, "message-2");
  assert.equal(chat.getMessageCount(), 1);
});

test("History retains only the newest 80 messages", () => {
  const chat = new ChatStore();

  for (let index = 1; index <= 100; index++) {
    chat.addUserMessage(`Message ${index}`);
  }

  const messages = chat.getMessages();

  assert.equal(messages.length, 80);
  assert.equal(messages[0].text, "Message 21");
  assert.equal(messages[79].text, "Message 100");
});

test("Message IDs remain unique after history limit eviction", () => {
  const chat = new ChatStore();

  for (let index = 1; index <= 85; index++) {
    chat.addUserMessage(`Message ${index}`);
  }

  const next = chat.addAssistantMessage("Latest");

  assert.equal(next.id, "message-86");
  assert.equal(chat.getMessageCount(), 80);
});

test("Messages preserve their timestamps", () => {
  const chat = new ChatStore();

  const message = chat.addMessage(
    "user",
    "Timestamp test",
    123456
  );

  assert.equal(message.timestamp, 123456);
});

test("Chat store rejects invalid timestamps", () => {
  const chat = new ChatStore();

  assert.throws(
    () => chat.addMessage("user", "Invalid", -1),
    /timestamp/
  );

  assert.throws(
    () => chat.addMessage("user", "Invalid", Infinity),
    /timestamp/
  );
});

test("Chat store returns independent message objects", () => {
  const chat = new ChatStore();

  chat.addUserMessage("Original");

  const messages = chat.getMessages();
  messages[0].text = "Modified";
  messages[0].id = "fake-id";

  const stored = chat.getMessages()[0];

  assert.equal(stored.text, "Original");
  assert.equal(stored.id, "message-1");
});
    
