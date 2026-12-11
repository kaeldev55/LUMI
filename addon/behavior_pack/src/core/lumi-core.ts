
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
  | "failed"
  | "stopping"
  | "stopped";

export class LumiCore {
  private readonly registry = new ModuleRegistry();

  private readonly initialization =
    new InitializationStateManager();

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

      const registryState =
        this.registry.getLifecycleState();

      if (registryState === "failed") {
        throw new Error(
          "One or more required modules failed to initialize."
        );
      }

      const hasFailures =
        registryState === "partial";

      this.initialization.complete(hasFailures);

      this.state = hasFailures
        ? "partial"
        : "ready";

      return this.state;
    } catch (error) {
      console.error(
        "[LUMI] Core startup failed:",
        error
      );

      this.initialization.fail(error);
      this.state = "failed";

      return this.state;
    }
  }

  shutdown(): LumiCoreState {
    if (
      this.state === "stopping" ||
      this.state === "stopped" ||
      this.state === "idle"
    ) {
      return this.state;
    }

    this.state = "stopping";

    try {
      this.registry.shutdownAll();
    } catch (error) {
      console.error(
        "[LUMI] Core shutdown failed:",
        error
      );
    }

    this.state =
      this.registry.getLifecycleState() === "failed"
        ? "failed"
        : "stopped";

    return this.state;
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

  getLifecycleErrors() {
    return this.registry.getLifecycleErrors();
  }

  getDiagnostics(): LumiDiagnostics {
    return createDiagnostics(
      this.state,
      this.registry.getDiagnostics()
    );
  }
}
