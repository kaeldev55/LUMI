import type { LumiModule } from "../module-registry.js";

let active = false;

export const coreDiagnosticsModule: LumiModule = {
  id: "core-diagnostics",

  initialize(): void {
    active = true;

    console.info("[LUMI] Core Diagnostics module initialized.");
  }
};

export function isCoreDiagnosticsActive(): boolean {
  return active;
}
