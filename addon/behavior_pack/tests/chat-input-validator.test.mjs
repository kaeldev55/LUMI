
import test from "node:test";
import assert from "node:assert/strict";

import {
  validateChatInput
} from "../scripts/interface/chat-input-validator.js";

test("Validator accepts a normal message", () => {
  const result = validateChatInput("Hello LUMI");

  assert.deepEqual(result, {
    kind: "message",
    text: "Hello LUMI"
  });
});

test("Validator trims surrounding whitespace", () => {
  const result = validateChatInput("  Hello LUMI  ");

  assert.deepEqual(result, {
    kind: "message",
    text: "Hello LUMI"
  });
});

test("Validator rejects empty messages", () => {
  assert.deepEqual(
    validateChatInput("   "),
    { kind: "empty" }
  );

  assert.deepEqual(
    validateChatInput(""),
    { kind: "empty" }
  );
});

test("Validator rejects non-string input", () => {
  assert.deepEqual(
    validateChatInput(null),
    { kind: "invalid-type" }
  );

  assert.deepEqual(
    validateChatInput(123),
    { kind: "invalid-type" }
  );
});

test("Validator accepts messages at the maximum length", () => {
  const message = "x".repeat(2000);
  const result = validateChatInput(message);

  assert.equal(result.kind, "message");

  if (result.kind === "message") {
    assert.equal(result.text.length, 2000);
  }
});

test("Validator rejects messages exceeding the maximum length", () => {
  const result = validateChatInput("x".repeat(2001));

  assert.deepEqual(result, {
    kind: "too-long",
    actualLength: 2001,
    maxLength: 2000
  });
});

test("Validator recognizes help command", () => {
  assert.deepEqual(
    validateChatInput("/help"),
    {
      kind: "command",
      command: "help"
    }
  );
});

test("Validator recognizes clear command", () => {
  assert.deepEqual(
    validateChatInput("/clear"),
    {
      kind: "command",
      command: "clear"
    }
  );
});

test("Validator recognizes navigation commands", () => {
  assert.deepEqual(
    validateChatInput("/back"),
    {
      kind: "command",
      command: "back"
    }
  );

  assert.deepEqual(
    validateChatInput("/home"),
    {
      kind: "command",
      command: "back"
    }
  );
});

test("Validator handles commands without case sensitivity", () => {
  assert.deepEqual(
    validateChatInput("/HELP"),
    {
      kind: "command",
      command: "help"
    }
  );
});

test("Validator identifies unknown commands", () => {
  assert.deepEqual(
    validateChatInput("/unknown"),
    {
      kind: "command",
      command: "unknown"
    }
  );
});

test("Validator rejects invalid maximum length configuration", () => {
  assert.throws(
    () => validateChatInput("Hello", 0),
    /Invalid chat input length limit/
  );

  assert.throws(
    () => validateChatInput("Hello", 1.5),
    /Invalid chat input length limit/
  );
});
