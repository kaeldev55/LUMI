
import test from "node:test";
import assert from "node:assert/strict";

import {
  formatChatHistory
} from "../scripts/interface/chat-history-formatter.js";

test("Empty history displays the local chat welcome message", () => {
  const result = formatChatHistory([]);

  assert.match(result, /LUMI LOCAL CHAT/);
  assert.match(result, /Local Mode/);
});

test("History displays total message count", () => {
  const messages = [
    { role: "user", text: "Hello" },
    { role: "assistant", text: "Hi" }
  ];

  const result = formatChatHistory(messages);

  assert.match(result, /Messages: 2/);
});

test("History preserves user assistant and system roles", () => {
  const messages = [
    { role: "user", text: "Hello" },
    { role: "assistant", text: "Welcome" },
    { role: "system", text: "Notice" }
  ];

  const result = formatChatHistory(messages);

  assert.match(result, /USER:/);
  assert.match(result, /ASSISTANT:/);
  assert.match(result, /SYSTEM:/);
});

test("History indicates hidden earlier messages", () => {
  const messages = Array.from(
    { length: 9 },
    (_, index) => ({
      role: "user",
      text: `Message ${index + 1}`
    })
  );

  const result = formatChatHistory(messages);

  assert.match(result, /Messages: 9/);
  assert.match(result, /3 earlier message\(s\) hidden/);
  assert.match(result, /Message 4/);
  assert.match(result, /Message 9/);
  assert.doesNotMatch(result, /Message 1\n/);
});

test("Long messages receive a truncation marker", () => {
  const messages = [
    {
      role: "user",
      text: "A".repeat(250)
    }
  ];

  const result = formatChatHistory(messages);

  assert.match(result, /\[truncated\]/);
});

test("Short messages are not marked as truncated", () => {
  const result = formatChatHistory([
    { role: "user", text: "Hello LUMI" }
  ]);

  assert.match(result, /Hello LUMI/);
  assert.doesNotMatch(result, /\[truncated\]/);
});

test("Custom display limits are respected", () => {
  const messages = [
    { role: "user", text: "First" },
    { role: "user", text: "Second" },
    { role: "user", text: "Third" }
  ];

  const result = formatChatHistory(messages, {
    maxVisibleMessages: 2,
    maxMessageLength: 10
  });

  assert.match(result, /1 earlier message/);
  assert.doesNotMatch(result, /First/);
  assert.match(result, /Second/);
  assert.match(result, /Third/);
});

test("Invalid display limits are rejected", () => {
  assert.throws(
    () => formatChatHistory([], {
      maxVisibleMessages: 0
    }),
    /visible message limit/
  );

  assert.throws(
    () => formatChatHistory([], {
      maxMessageLength: -1
    }),
    /message length limit/
  );
});
