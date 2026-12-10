import type { LumiModule } from "../module-registry.js";
import { lumiLogger } from "../logger.js";

export const loggerModule: LumiModule = {
  id: "logger",

  initialize(): void {
    lumiLogger.info(
      "core",
      "LUMI logging system initialized."
    );
  }
};
