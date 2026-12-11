
import type {
  LifecycleError,
  ModuleResourceScope
} from "./lifecycle-types.js";

type CleanupCallback = () => void;

export class ModuleResourceManager
  implements ModuleResourceScope {
  private readonly cleanups: CleanupCallback[] = [];
  private readonly errors: LifecycleError[] = [];

  private cleaned = false;

  constructor(
    private readonly moduleId: string
  ) {
    if (!/^[a-z0-9_-]{2,40}$/.test(moduleId)) {
      throw new Error(`Invalid resource owner ID: ${moduleId}`);
    }
  }

  add(cleanup: CleanupCallback): void {
    if (this.cleaned) {
      throw new Error(
        `Cannot register resources after cleanup: ${this.moduleId}`
      );
    }

    if (typeof cleanup !== "function") {
      throw new Error("Cleanup callback must be a function.");
    }

    this.cleanups.push(cleanup);
  }

  cleanup(): void {
    if (this.cleaned) {
      return;
    }

    this.cleaned = true;

    while (this.cleanups.length > 0) {
      const callback = this.cleanups.pop();

      if (!callback) {
        continue;
      }

      try {
        callback();
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : String(error);

        this.errors.push({
          type: "resource-cleanup",
          moduleId: this.moduleId,
          message,
          timestamp: Date.now()
        });

        console.error(
          `[LUMI] Resource cleanup failed for ${this.moduleId}:`,
          message
        );
      }
    }
  }

  getResourceCount(): number {
    return this.cleanups.length;
  }

  getCleanupErrors(): LifecycleError[] {
    return this.errors.map(error => ({ ...error }));
  }

  isCleaned(): boolean {
    return this.cleaned;
  }
  }
