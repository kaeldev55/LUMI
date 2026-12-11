
export type InitializationState =
  | "idle"
  | "starting"
  | "ready"
  | "partial"
  | "failed"
  | "retrying";

export interface InitializationSnapshot {
  state: InitializationState;
  attempts: number;
  retryCount: number;
  startedAt: number | null;
  completedAt: number | null;
  lastError: string | null;
}

export interface InitializationTransition {
  from: InitializationState;
  to: InitializationState;
}

const ALLOWED_TRANSITIONS: Record<
  InitializationState,
  readonly InitializationState[]
> = {
  idle: ["starting"],
  starting: ["ready", "partial", "failed"],
  ready: [],
  partial: [],
  failed: ["retrying"],
  retrying: ["ready", "partial", "failed"],
};

export class InitializationStateManager {
  private currentState: InitializationState = "idle";
  private attempts = 0;
  private retryCount = 0;
  private startedAt: number | null = null;
  private completedAt: number | null = null;
  private lastError: string | null = null;

  get state(): InitializationState {
    return this.currentState;
  }

  get isRunning(): boolean {
    return (
      this.currentState === "starting" ||
      this.currentState === "retrying"
    );
  }

  get isComplete(): boolean {
    return (
      this.currentState === "ready" ||
      this.currentState === "partial"
    );
  }

  get snapshot(): InitializationSnapshot {
    return {
      state: this.currentState,
      attempts: this.attempts,
      retryCount: this.retryCount,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      lastError: this.lastError,
    };
  }

  begin(): void {
    if (this.currentState !== "idle") {
      throw new Error(
        `Cannot begin initialization from state: ${this.currentState}`,
      );
    }

    this.transition("starting");
    this.attempts += 1;
    this.startedAt = Date.now();
    this.completedAt = null;
    this.lastError = null;
  }

  beginRetry(): void {
    if (this.currentState !== "failed") {
      throw new Error(
        `Cannot retry initialization from state: ${this.currentState}`,
      );
    }

    this.transition("retrying");
    this.attempts += 1;
    this.retryCount += 1;
    this.startedAt = Date.now();
    this.completedAt = null;
    this.lastError = null;
  }

  complete(partial = false): void {
    if (!this.isRunning) {
      throw new Error(
        `Cannot complete initialization from state: ${this.currentState}`,
      );
    }

    this.transition(partial ? "partial" : "ready");
    this.completedAt = Date.now();
  }

  fail(error: unknown): void {
    if (!this.isRunning) {
      throw new Error(
        `Cannot fail initialization from state: ${this.currentState}`,
      );
    }

    this.lastError =
      error instanceof Error
        ? error.message
        : String(error);

    this.transition("failed");
    this.completedAt = Date.now();
  }

  reset(): void {
    if (this.isRunning) {
      throw new Error(
        "Cannot reset initialization while startup is running",
      );
    }

    this.currentState = "idle";
    this.attempts = 0;
    this.retryCount = 0;
    this.startedAt = null;
    this.completedAt = null;
    this.lastError = null;
  }

  private transition(next: InitializationState): void {
    const allowed = ALLOWED_TRANSITIONS[this.currentState];

    if (!allowed.includes(next)) {
      throw new Error(
        `Invalid initialization transition: ${this.currentState} -> ${next}`,
      );
    }

    this.currentState = next;
  }
          }
