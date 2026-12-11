
export type BootstrapState =
  | "idle"
  | "starting"
  | "ready"
  | "partial"
  | "failed";

export interface BootstrapSnapshot {
  state: BootstrapState;
  startedAt: number | null;
  completedAt: number | null;
  lastError: string | null;
}

export class BootstrapStateManager {
  private currentState: BootstrapState = "idle";
  private startedAt: number | null = null;
  private completedAt: number | null = null;
  private lastError: string | null = null;

  get state(): BootstrapState {
    return this.currentState;
  }

  get isRunning(): boolean {
    return this.currentState === "starting";
  }

  get snapshot(): BootstrapSnapshot {
    return {
      state: this.currentState,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      lastError: this.lastError,
    };
  }

  begin(): boolean {
    if (this.currentState !== "idle") {
      return false;
    }

    this.currentState = "starting";
    this.startedAt = Date.now();
    this.completedAt = null;
    this.lastError = null;

    return true;
  }

  complete(state: "ready" | "partial"): void {
    if (!this.isRunning) {
      throw new Error(
        `Cannot complete bootstrap from state: ${this.currentState}`,
      );
    }

    this.currentState = state;
    this.completedAt = Date.now();
  }

  fail(error: unknown): void {
    if (!this.isRunning) {
      throw new Error(
        `Cannot fail bootstrap from state: ${this.currentState}`,
      );
    }

    this.lastError =
      error instanceof Error
        ? error.message
        : String(error);

    this.currentState = "failed";
    this.completedAt = Date.now();
  }
}
