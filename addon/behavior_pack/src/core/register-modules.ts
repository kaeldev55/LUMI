import type { LumiCore } from "./lumi-core.js";
import { coreDiagnosticsModule } from "./modules/core-diagnostics.module.js";

export function registerCoreModules(core: LumiCore): void {
  core.registerModule(coreDiagnosticsModule);
}
