import {
  ModuleRegistry,
  type LumiModule
} from "./module-registry.js";

import {
  createDiagnostics,
  type LumiDiagnostics
} from "./diagnostics.js";

export type LumiCoreState =
  | "idle"
  | "starting"
  | "ready"
  | "partial"
  | "failed";

export class LumiCore {
  private readonly registry = new ModuleRegistry();

  private state: LumiCoreState = "idle";

  registerModule(module: LumiModule): void {
    if (this.state !== "idle") {
      throw new Error(
        "Modules cannot be registered after core startup."
      );
    }

    this.registry.register(module);
  }

  start(): LumiCoreState {
    if (this.state !== "idle") {
      return this.state;
    }

    this.state = "starting";

    try {
      this.registry.initializeAll();

      const statuses = Object.values(
        this.registry.getStatus()
      );

      const failed = statuses.filter(
        status => status === "failed"
      ).length;

      this.state =
        failed === 0 ? "ready" : "partial";

      return this.state;
    } catch (error) {
      console.error("[LUMI] Core startup failed:", error);

      this.state = "failed";

      return this.state;
    }
  }

  getState(): LumiCoreState {
    return this.state;
  }

  getModuleStatuses() {
    return this.registry.getStatus();
  }

  getModuleCount(): number {
    return this.registry.getCount();
  }

  getDiagnostics(): LumiDiagnostics {
    return createDiagnostics(
      this.state,
      this.registry.getDiagnostics()
    );
  }
}
