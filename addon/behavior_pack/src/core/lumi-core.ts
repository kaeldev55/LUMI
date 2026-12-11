
import {
  ModuleRegistry,
  type LumiModule
} from "./module-registry.js";

import {
  createDiagnostics,
  type LumiDiagnostics
} from "./diagnostics.js";

import {
  InitializationStateManager,
  type InitializationSnapshot
} from "./initialization-state.js";

export type LumiCoreState =
  | "idle"
  | "starting"
  | "ready"
  | "partial"
  | "failed";

export class LumiCore {
  private readonly registry = new ModuleRegistry();
  private readonly initialization = new InitializationStateManager();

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

    this.initialization.begin();
    this.state = "starting";

    try {
      this.registry.initializeAll();

      const statuses = Object.values(
        this.registry.getStatus()
      );

      const failed = statuses.filter(
        status => status === "failed"
      ).length;

      const partial = failed > 0;

      this.initialization.complete(partial);
      this.state = partial ? "partial" : "ready";

      return this.state;
    } catch (error) {
      console.error("[LUMI] Core startup failed:", error);

      this.initialization.fail(error);
      this.state = "failed";

      return this.state;
    }
  }

  getState(): LumiCoreState {
    return this.state;
  }

  getInitializationSnapshot(): InitializationSnapshot {
    return this.initialization.snapshot;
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
