import type {
  LumiPlatformCapabilities,
  LumiPlatformInfo,
  LumiPlatformStatus
} from "./platform-types.js";

const DEFAULT_CAPABILITIES: LumiPlatformCapabilities = {
  worldEvents: true,
  playerRead: false,
  worldRead: false,
  navigation: false,
  cloudTransport: false,
  floatingOverlay: false
};

export class LumiPlatformAdapter {
  private status: LumiPlatformStatus = "initializing";

  private readonly capabilities: LumiPlatformCapabilities;

  constructor(
    capabilities: LumiPlatformCapabilities = DEFAULT_CAPABILITIES
  ) {
    this.capabilities = { ...capabilities };
  }

  markWorldReady(): void {
    this.status = "ready";
  }

  markUnavailable(): void {
    this.status = "unavailable";
  }

  getStatus(): LumiPlatformStatus {
    return this.status;
  }

  getCapabilities(): LumiPlatformCapabilities {
    return { ...this.capabilities };
  }

  getInfo(): LumiPlatformInfo {
    return {
      platform: "minecraft-bedrock-script-api",
      status: this.status,
      capabilities: this.getCapabilities()
    };
  }
}

export const lumiPlatform = new LumiPlatformAdapter();
