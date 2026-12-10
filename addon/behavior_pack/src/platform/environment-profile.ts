import type {
  CapabilityDefinition
} from "./capability-registry.js";

import type {
  LumiPlatformStatus
} from "./platform-types.js";

export type RuntimeEnvironment =
  | "minecraft-bedrock-script-api"
  | "unknown";

export interface EnvironmentProfile {
  environment: RuntimeEnvironment;
  platformStatus: LumiPlatformStatus;
  detectedAt: number;
  capabilityCount: number;
  availableCapabilities: string[];
  unavailableCapabilities: string[];
  unverifiedCapabilities: string[];
}

export function createEnvironmentProfile(
  status: LumiPlatformStatus,
  capabilities: CapabilityDefinition[],
  detectedAt: number = Date.now()
): EnvironmentProfile {
  if (!Number.isFinite(detectedAt) || detectedAt < 0) {
    throw new Error("Invalid environment detection timestamp.");
  }

  return {
    environment: "minecraft-bedrock-script-api",
    platformStatus: status,
    detectedAt,
    capabilityCount: capabilities.length,
    availableCapabilities: capabilities
      .filter(item => item.status === "available")
      .map(item => item.id),
    unavailableCapabilities: capabilities
      .filter(item => item.status === "unavailable")
      .map(item => item.id),
    unverifiedCapabilities: capabilities
      .filter(item => item.status === "unverified")
      .map(item => item.id)
  };
}
