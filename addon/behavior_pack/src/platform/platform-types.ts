export type LumiPlatformStatus =
  | "initializing"
  | "ready"
  | "unavailable";

export interface LumiPlatformCapabilities {
  worldEvents: boolean;
  playerRead: boolean;
  worldRead: boolean;
  navigation: boolean;
  cloudTransport: boolean;
  floatingOverlay: boolean;
}

export interface LumiPlatformInfo {
  platform: "minecraft-bedrock-script-api";
  status: LumiPlatformStatus;
  capabilities: LumiPlatformCapabilities;
}
