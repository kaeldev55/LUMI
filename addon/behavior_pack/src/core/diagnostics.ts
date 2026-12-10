import type { ModuleStatus } from "./module-registry.js";

export interface ModuleDiagnostic {
  id: string;
  status: ModuleStatus;
  error?: string;
}

export interface LumiDiagnostics {
  state: "idle" | "starting" | "ready" | "partial" | "failed";
  totalModules: number;
  initializedModules: number;
  failedModules: number;
  pendingModules: number;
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

  const pendingModules = modules.filter(
    module => module.status === "registered"
  ).length;

  return {
    state,
    totalModules: modules.length,
    initializedModules,
    failedModules,
    pendingModules,
    modules: modules.map(module => ({ ...module }))
  };
}
