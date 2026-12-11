
/**
 * LUMI Runtime Lifecycle Contracts
 *
 * Defines shared types for Core and module lifecycle management.
 * This file contains contracts only.
 */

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
  message: string;
  moduleId?: string;
  dependencyId?: string;
  timestamp: number;
}

export interface ModuleResourceScope {
  /**
   * Register a cleanup callback for a resource owned by this module.
   */
  add(cleanup: () => void): void;

  /**
   * Execute registered cleanup callbacks.
   * Cleanup order is managed by the implementation.
   */
  cleanup(): void;

  /**
   * Return the number of registered cleanup callbacks.
   */
  getResourceCount(): number;
}

export interface ModuleContext {
  /**
   * Resource scope owned by the current module.
   */
  resources: ModuleResourceScope;
}

export interface LifecycleModule {
  /**
   * Unique module identifier.
   */
  id: string;

  /**
   * IDs of modules that must initialize before this module.
   */
  dependencies?: string[];

  /**
   * Whether this module is required for full Core readiness.
   * Defaults to true in the future registry implementation.
   */
  required?: boolean;

  /**
   * Initialize the module.
   */
  initialize(context: ModuleContext): void;

  /**
   * Release resources owned by the module.
   */
  shutdown?(): void;
}

export interface ModuleLifecycleSnapshot {
  id: string;
  state: ModuleLifecycleState;
  dependencies: string[];
  required: boolean;
  resourceCount: number;
  error?: LifecycleError;
}

export interface CoreLifecycleSnapshot {
  state: CoreLifecycleState;
  startedAt: number | null;
  stoppedAt: number | null;
  moduleCount: number;
  initializedModuleCount: number;
  failedModuleCount: number;
  skippedModuleCount: number;
  cleanupErrorCount: number;
}
