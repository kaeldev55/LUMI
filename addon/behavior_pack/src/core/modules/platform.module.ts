import type { LumiModule } from "../module-registry.js";

import { lumiPlatform } from "../../platform/platform-adapter.js";
import { lumiLogger } from "../logger.js";

export const platformModule: LumiModule = {
  id: "platform",

  initialize(): void {
    const info = lumiPlatform.getInfo();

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
      `World events available: ${info.capabilities.worldEvents}`
    );

    lumiLogger.info(
      "platform",
      "Unverified platform capabilities remain disabled."
    );
  }
};
