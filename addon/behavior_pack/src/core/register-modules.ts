
import type { LumiCore } from "./lumi-core.js";

import { coreDiagnosticsModule } from "./modules/core-diagnostics.module.js";
import { eventBusModule } from "./modules/event-bus.module.js";
import { loggerModule } from "./modules/logger.module.js";
import { configModule } from "./modules/config.module.js";
import { platformModule } from "./modules/platform.module.js";
import { playerModule } from "./modules/player.module.js";
import { worldModule } from "./modules/world.module.js";

export function registerCoreModules(core: LumiCore): void {
  core.registerModule({
    ...coreDiagnosticsModule,
    required: true
  });

  core.registerModule({
    ...eventBusModule,
    required: true
  });

  core.registerModule({
    ...loggerModule,
    required: true
  });

  core.registerModule({
    ...configModule,
    required: true,
    dependencies: ["logger"]
  });

  core.registerModule({
    ...platformModule,
    required: true,
    dependencies: ["logger"]
  });

  core.registerModule({
    ...playerModule,
    required: false,
    dependencies: ["logger", "platform"]
  });

  core.registerModule({
    ...worldModule,
    required: false,
    dependencies: ["logger", "platform"]
  });
}
