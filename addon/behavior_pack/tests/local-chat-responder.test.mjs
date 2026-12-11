
import test from "node:test";
import assert from "node:assert/strict";

import {
  LocalChatResponder
} from "../scripts/interface/local-chat-responder.js";

test("Responder handles Indonesian greetings", () => {
  const responder = new LocalChatResponder();

  const result = responder.respond("Halo LUMI!");

  assert.equal(result.source, "local-rule");
  assert.match(result.text, /Halo/i);
});

test("Responder handles English greetings", () => {
  const responder = new LocalChatResponder();

  const result = responder.respond("Hello LUMI");

  assert.match(result.text, /Hello|Halo/i);
});

test("Responder explains its identity", () => {
  const responder = new LocalChatResponder();

  const result = responder.respond("Siapa kamu?");

  assert.match(result.text, /LUMI/);
  assert.match(result.text, /Local Mode/);
});

test("Responder provides help information", () => {
  const responder = new LocalChatResponder();

  const result = responder.respond("Apa saja fitur kamu?");

  assert.match(result.text, /Local Mode/);
  assert.match(result.text, /World/);
});

test("Responder recognizes Minecraft topics", () => {
  const responder = new LocalChatResponder();

  const result = responder.respond(
    "Apa itu Minecraft Bedrock?"
  );

  assert.match(result.text, /Minecraft Bedrock/);
});

test("Responder recognizes thanks", () => {
  const responder = new LocalChatResponder();

  const result = responder.respond("Terima kasih!");

  assert.match(result.text, /Sama-sama/);
});

test("Responder gives a clear fallback for unknown topics", () => {
  const responder = new LocalChatResponder();

  const result = responder.respond(
    "Ceritakan tentang astronomi."
  );

  assert.match(result.text, /belum memiliki aturan respons/i);
  assert.match(result.text, /AI cloud belum aktif/i);
});

test("Responder rejects empty messages", () => {
  const responder = new LocalChatResponder();

  assert.throws(
    () => responder.respond("   "),
    /cannot be empty/i
  );
});

test("Responder rejects non-string messages", () => {
  const responder = new LocalChatResponder();

  assert.throws(
    () => responder.respond(123),
    /must be a string/i
  );
});
