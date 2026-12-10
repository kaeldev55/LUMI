export type ModuleStatus =
  | "registered"
  | "initialized"
  | "failed";

export interface LumiModule {
  id: string;
  initialize: () => void;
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
}

export class ModuleRegistry {
  private readonly modules = new Map<string, ModuleRecord>();

  register(module: LumiModule): void {
    const id = module.id.trim();

    if (!/^[a-z0-9_-]{2,40}$/.test(id)) {
      throw new Error(`Invalid module ID: ${module.id}`);
    }

    if (this.modules.has(id)) {
      throw new Error(`Module already registered: ${id}`);
    }

    this.modules.set(id, {
      module,
      status: "registered"
    });
  }

  initializeAll(): void {
    for (const [id, record] of this.modules) {
      if (record.status !== "registered") {
        continue;
      }

      try {
        record.module.initialize();
        record.status = "initialized";
        record.error = undefined;
      } catch (error) {
        record.status = "failed";
        record.error =
          error instanceof Error
            ? error.message
            : "Unknown initialization error";

        console.error(
          `[LUMI] Module initialization failed: ${id}`,
          record.error
        );
      }
    }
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

  getCount(): number {
    return this.modules.size;
  }
}
