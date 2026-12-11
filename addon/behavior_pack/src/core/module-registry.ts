
import type {
  LifecycleError,
  ModuleContext
} from "./lifecycle-types.js";

import { ModuleResourceManager } from "./resource-manager.js";
import { ModuleDependencyResolver } from "./module-dependency-resolver.js";

export type ModuleStatus =
  | "registered"
  | "initializing"
  | "initialized"
  | "failed"
  | "skipped"
  | "stopping"
  | "stopped";

export type RegistryLifecycleState =
  | "idle"
  | "initializing"
  | "ready"
  | "partial"
  | "failed"
  | "stopping"
  | "stopped";

export interface LumiModule {
  id: string;
  dependencies?: string[];
  required?: boolean;
  initialize: (context: ModuleContext) => void;
  shutdown?: () => void;
}

export interface ModuleDiagnostic {
  id: string;
  status: ModuleStatus;
  error?: string;
}

interface ModuleRecord {
  module: LumiModule;
  status: ModuleStatus;
  error?: string;
  resources: ModuleResourceManager;
}

export class ModuleRegistry {
  private readonly modules = new Map<string, ModuleRecord>();
  private readonly resolver = new ModuleDependencyResolver();
  private readonly lifecycleErrors: LifecycleError[] = [];

  private initializedOrder: string[] = [];
  private lifecycleState: RegistryLifecycleState = "idle";

  private recordError(
    type: LifecycleError["type"],
    moduleId: string,
    error: unknown
  ): void {
    this.lifecycleErrors.push({
      type,
      moduleId,
      message:
        error instanceof Error
          ? error.message
          : String(error),
      timestamp: Date.now()
    });
  }

  private collectResourceErrors(
    resources: ModuleResourceManager
  ): void {
    const errors = resources.getCleanupErrors();

    for (const error of errors) {
      const alreadyRecorded = this.lifecycleErrors.some(
        existing =>
          existing.type === error.type &&
          existing.moduleId === error.moduleId &&
          existing.message === error.message &&
          existing.timestamp === error.timestamp
      );

      if (!alreadyRecorded) {
        this.lifecycleErrors.push({ ...error });
      }
    }
  }

  register(module: LumiModule): void {
    if (this.lifecycleState !== "idle") {
      throw new Error(
        "Modules cannot be registered after registry startup."
      );
    }

    if (
      typeof module.id !== "string" ||
      !/^[a-z0-9_-]{2,40}$/.test(module.id)
    ) {
      throw new Error(
        `Invalid module ID: ${String(module.id)}`
      );
    }

    if (this.modules.has(module.id)) {
      throw new Error(
        `Module already registered: ${module.id}`
      );
    }

    if (typeof module.initialize !== "function") {
      throw new Error(
        `Module "${module.id}" must provide an initialize function.`
      );
    }

    const normalizedModule: LumiModule = {
      ...module,
      dependencies: [...(module.dependencies ?? [])]
    };

    this.modules.set(module.id, {
      module: normalizedModule,
      status: "registered",
      resources: new ModuleResourceManager(module.id)
    });
  }

  initializeAll(): void {
    if (this.lifecycleState !== "idle") {
      throw new Error(
        `Cannot initialize registry from state: ${this.lifecycleState}`
      );
    }

    this.lifecycleState = "initializing";

    try {
      const registeredModules = Array.from(
        this.modules.values(),
        record => record.module
      );

      const orderedModules = this.resolver.resolve(
        registeredModules
      );

      for (const module of orderedModules) {
        const record = this.modules.get(module.id);

        if (!record || record.status !== "registered") {
          continue;
        }

        const failedDependency = (
          module.dependencies ?? []
        ).find(dependencyId => {
          const dependency = this.modules.get(dependencyId);

          return dependency?.status !== "initialized";
        });

        if (failedDependency) {
          record.status = "skipped";
          record.error =
            `Dependency "${failedDependency}" did not initialize.`;

          this.recordError(
            "dependency",
            module.id,
            record.error
          );

          continue;
        }

        record.status = "initializing";

        const context: ModuleContext = {
          resources: record.resources
        };

        try {
          module.initialize(context);

          record.status = "initialized";
          this.initializedOrder.push(module.id);
        } catch (error) {
          record.status = "failed";
          record.error =
            error instanceof Error
              ? error.message
              : String(error);

          this.recordError(
            "initialization",
            module.id,
            error
          );

          record.resources.cleanup();
          this.collectResourceErrors(record.resources);

          console.error(
            `[LUMI] Module initialization failed: ${module.id}`,
            record.error
          );
        }
      }

      const requiredFailures = Array.from(
        this.modules.values()
      ).some(record =>
        record.module.required === true &&
        (
          record.status === "failed" ||
          record.status === "skipped"
        )
      );

      const optionalFailures = Array.from(
        this.modules.values()
      ).some(record =>
        record.module.required !== true &&
        (
          record.status === "failed" ||
          record.status === "skipped"
        )
      );

      if (requiredFailures) {
        this.lifecycleState = "failed";
      } else if (optionalFailures) {
        this.lifecycleState = "partial";
      } else {
        this.lifecycleState = "ready";
      }
    } catch (error) {
      this.lifecycleState = "failed";
      throw error;
    }
  }

  shutdownAll(): void {
    if (
      this.lifecycleState === "stopped" ||
      this.lifecycleState === "idle"
    ) {
      return;
    }

    if (this.lifecycleState === "stopping") {
      return;
    }

    const previousErrorCount =
      this.lifecycleErrors.length;

    this.lifecycleState = "stopping";

    const shutdownOrder = [
      ...this.initializedOrder
    ].reverse();

    for (const id of shutdownOrder) {
      const record = this.modules.get(id);

      if (!record || record.status !== "initialized") {
        continue;
      }

      record.status = "stopping";

      try {
        record.module.shutdown?.();
      } catch (error) {
        record.error =
          error instanceof Error
            ? error.message
            : String(error);

        this.recordError(
          "shutdown",
          id,
          error
        );

        console.error(
          `[LUMI] Module shutdown failed: ${id}`,
          record.error
        );
      } finally {
        record.resources.cleanup();
        this.collectResourceErrors(record.resources);

        record.status = "stopped";
      }
    }

    this.initializedOrder = [];

    const shutdownFailed =
      this.lifecycleErrors.length > previousErrorCount;

    this.lifecycleState = shutdownFailed
      ? "failed"
      : "stopped";
  }

  getLifecycleState(): RegistryLifecycleState {
    return this.lifecycleState;
  }

  getStatus(): Record<string, ModuleStatus> {
    const result: Record<string, ModuleStatus> = {};

    for (const [id, record] of this.modules) {
      result[id] = record.status;
    }

    return result;
  }

  getDiagnostics(): ModuleDiagnostic[] {
    return Array.from(
      this.modules.entries(),
      ([id, record]) => ({
        id,
        status: record.status,
        ...(record.error
          ? { error: record.error }
          : {})
      })
    );
  }

  getLifecycleErrors(): LifecycleError[] {
    return this.lifecycleErrors.map(error => ({
      ...error
    }));
  }

  getCount(): number {
    return this.modules.size;
  }
}
