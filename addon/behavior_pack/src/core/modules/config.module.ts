import type { LumiModule } from "../module-registry.js";
import { lumiConfig } from "../config.js";
import { lumiLogger } from "../logger.js";

export const configModule: LumiModule = {
  id: "config",

  initialize(): void {
    lumiLogger.info(
      "config",
      "Configuration system initialized."
    );

    lumiLogger.info(
      "config",
      `Debug mode: ${lumiConfig.get("debugMode")}`
    );
  }
};
