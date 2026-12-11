
export type CoreLifecycleState =
  | "idle"
  | "starting"
  | "ready"
  | "partial"
  | "stopping"
  | "stopped"
  | "failed";

export type ModuleLifecycleState =
  | "registered"
  | "initializing"
  | "initialized"
  | "failed"
  | "stopping"
  | "stopped"
  | "skipped";

export type ModuleFailureType =
  | "initialization"
  | "dependency"
  | "shutdown"
  | "resource-cleanup";

export interface LifecycleError {
  type: ModuleFailureType;
  moduleId: string;
  message: string;
  timestamp: number;
}

export interface ModuleResourceScope {
  add(cleanup: () => void): void;
  cleanup(): LifecycleError[];
  getResourceCount(): number;
}

export interface ModuleContext {
  resources: ModuleResourceScope;
}

export interface LifecycleModule {
  id: string;
  dependencies?: string[];
  required?: boolean;
  initialize(context: ModuleContext): void;
  shutdown?(): void;
}

export interface ModuleLifecycleSnapshot {
  id: string;
  state: ModuleLifecycleState;
  error?: string;
}

export interface CoreLifecycleSnapshot {
  state: CoreLifecycleState;
  modules: ModuleLifecycleSnapshot[];
  errors: LifecycleError[];
}
