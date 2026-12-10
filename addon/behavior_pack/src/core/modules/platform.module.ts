import type { LumiModule } from "../module-registry.js";

import { lumiPlatform } from "../../platform/platform-adapter.js";
import { lumiCapabilities } from "../../platform/default-capabilities.js";
import {
  createEnvironmentProfile
} from "../../platform/environment-profile.js";
import {
  lumiEnvironmentProfile
} from "../../platform/environment-profile-instance.js";
import { lumiLogger } from "../logger.js";

export const platformModule: LumiModule = {
  id: "platform",

  initialize(): void {
    const info = lumiPlatform.getInfo();
    const capabilities = lumiCapabilities.list();

    const profile = createEnvironmentProfile(
      info.status,
      capabilities
    );

    lumiEnvironmentProfile.set(profile);

    lumiLogger.info(
      "platform",
      `Platform detected: ${info.platform}`
    );

    lumiLogger.info(
      "platform",
      `Platform status: ${info.status}`
    );

    lumiLogger.info(
      "platform",
      `Environment: ${profile.environment}`
    );

    lumiLogger.info(
      "platform",
      `Available capabilities: ${profile.availableCapabilities.length}`
    );

    lumiLogger.info(
      "platform",
      `Unavailable capabilities: ${profile.unavailableCapabilities.length}`
    );

    lumiLogger.info(
      "platform",
      `Unverified capabilities: ${profile.unverifiedCapabilities.length}`
    );

    console.info(
      "[LUMI] Environment Profile:",
      JSON.stringify(profile)
    );
  }
};
