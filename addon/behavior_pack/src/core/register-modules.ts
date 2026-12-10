
import type { LumiCore } from "./lumi-core.js";

import { coreDiagnosticsModule } from "./modules/core-diagnostics.module.js";
import { eventBusModule } from "./modules/event-bus.module.js";
import { loggerModule } from "./modules/logger.module.js";
import { configModule } from "./modules/config.module.js";
import { platformModule } from "./modules/platform.module.js";
import { playerModule } from "./modules/player.module.js";
import { worldModule } from "./modules/world.module.js";

export function registerCoreModules(core: LumiCore): void {
  core.registerModule(coreDiagnosticsModule);
  core.registerModule(eventBusModule);
  core.registerModule(loggerModule);
  core.registerModule(configModule);
  core.registerModule(platformModule);
  core.registerModule(playerModule);
  core.registerModule(worldModule);
}
