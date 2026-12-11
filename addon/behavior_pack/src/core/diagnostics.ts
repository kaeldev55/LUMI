
import type { ModuleStatus } from "./module-registry.js";

export interface ModuleDiagnostic {
  id: string;
  status: ModuleStatus;
  error?: string;
}

export interface LumiDiagnostics {
  state:
    | "idle"
    | "starting"
    | "ready"
    | "partial"
    | "failed"
    | "stopping"
    | "stopped";

  totalModules: number;
  initializedModules: number;
  failedModules: number;
  skippedModules: number;
  pendingModules: number;
  stoppedModules: number;
  modules: ModuleDiagnostic[];
}

export function createDiagnostics(
  state: LumiDiagnostics["state"],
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
