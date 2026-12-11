
import type { ModuleStatus } from "./module-registry.js";
import type { LumiCoreState } from "./lumi-core.js";

export interface ModuleDiagnostic {
  id: string;
  status: ModuleStatus;
  error?: string;
}

export interface LumiDiagnostics {
  state: LumiCoreState;
  totalModules: number;
  initializedModules: number;
  failedModules: number;
  skippedModules: number;
  pendingModules: number;
  stoppedModules: number;
  modules: ModuleDiagnostic[];
}

export function createDiagnostics(
  state: LumiCoreState,
  modules: ModuleDiagnostic[]
): LumiDiagnostics {
  const initializedModules = modules.filter(
    module => module.status === "initialized"
  ).length;

  const failedModules = modules.filter(
    module => module.status === "failed"
  ).length;

  const skippedModules = modules.filter(
    module => module.status === "skipped"
  ).length;

  const pendingModules = modules.filter(
    module =>
      module.status === "registered" ||
      module.status === "initializing"
  ).length;

  const stoppedModules = modules.filter(
    module => module.status === "stopped"
  ).length;

  return {
    state,
    totalModules: modules.length,
    initializedModules,
    failedModules,
    skippedModules,
    pendingModules,
    stoppedModules,
    modules: modules.map(module => ({ ...module }))
  };
}
