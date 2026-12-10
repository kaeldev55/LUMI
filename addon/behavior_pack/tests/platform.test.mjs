import test from "node:test";
import assert from "node:assert/strict";

import {
  LumiPlatformAdapter
} from "../scripts/platform/platform-adapter.js";

test("Platform starts in initializing state", () => {
  const platform = new LumiPlatformAdapter();

  assert.equal(
    platform.getStatus(),
    "initializing"
  );
});

test("Platform becomes ready after world initialization", () => {
  const platform = new LumiPlatformAdapter();

  platform.markWorldReady();

  assert.equal(
    platform.getStatus(),
    "ready"
  );
});

test("Platform can report unavailable state", () => {
  const platform = new LumiPlatformAdapter();

  platform.markUnavailable();

  assert.equal(
    platform.getStatus(),
    "unavailable"
  );
});

test("Unverified capabilities remain disabled by default", () => {
  const platform = new LumiPlatformAdapter();

  const capabilities = platform.getCapabilities();

  assert.equal(capabilities.worldEvents, true);
  assert.equal(capabilities.playerRead, false);
  assert.equal(capabilities.worldRead, false);
  assert.equal(capabilities.navigation, false);
  assert.equal(capabilities.cloudTransport, false);
  assert.equal(capabilities.floatingOverlay, false);
});

test("Platform info returns a defensive capability copy", () => {
  const platform = new LumiPlatformAdapter();

  const info = platform.getInfo();

  info.capabilities.playerRead = true;

  assert.equal(
    platform.getCapabilities().playerRead,
    false
  );
});

test("Custom platform capabilities are supported", () => {
  const platform = new LumiPlatformAdapter({
    worldEvents: true,
    playerRead: true,
    worldRead: false,
    navigation: false,
    cloudTransport: false,
    floatingOverlay: false
  });

  assert.equal(
    platform.getCapabilities().playerRead,
    true
  );
});
