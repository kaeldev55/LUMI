import type { LumiModule } from "../module-registry.js";

import { lumiPlatform } from "../../platform/platform-adapter.js";
import { lumiCapabilities } from "../../platform/default-capabilities.js";
import { lumiLogger } from "../logger.js";

export const platformModule: LumiModule = {
  id: "platform",

  initialize(): void {
    const info = lumiPlatform.getInfo();
    const capabilities = lumiCapabilities.list();

    lumiLogger.info(
      "platform",
      `Platform detected: ${info.platform}`
    );

    lumiLogger.info(
      "platform",
      `Platform status: ${info.status}`
    );

    for (const capability of capabilities) {
      lumiLogger.info(
        "platform",
        `Capability ${capability.id}: ${capability.status}`
      );
    }

    lumiLogger.info(
      "platform",
      `Total registered capabilities: ${lumiCapabilities.getCount()}`
    );
  }
};
