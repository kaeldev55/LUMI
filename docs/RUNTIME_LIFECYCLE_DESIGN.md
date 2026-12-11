
# LUMI Runtime Lifecycle Design

**Document:** Runtime Lifecycle Design  
**Version:** 0.1.0  
**Status:** Design specification  
**Scope:** Behavior Pack runtime lifecycle  
**Project:** LUMI

---

## 1. Purpose

This document defines the target lifecycle architecture for LUMI Core and its modules.

The design establishes consistent rules for:

- Core startup and shutdown.
- Module initialization and cleanup.
- Module dependencies.
- Runtime resource ownership.
- Event subscription management.
- Failure isolation.
- Lifecycle diagnostics.

This document defines intended behavior. It does not claim that the lifecycle has been implemented.

## 2. Core Lifecycle States

LUMI Core will use the following states:

| State | Description |
|---|---|
| idle | Core has not started |
| starting | Core is initializing |
| ready | All required modules initialized |
| partial | Core started with one or more optional module failures |
| stopping | Core is shutting down |
| stopped | Core has completed shutdown |
| failed | Core startup or unrecoverable lifecycle operation failed |

### State Rules

- `idle` can transition to `starting`.
- `starting` can transition to `ready`, `partial`, or `failed`.
- `ready` can transition to `stopping`.
- `partial` can transition to `stopping`.
- `stopping` can transition to `stopped` or `failed`.
- `failed` cannot automatically restart.
- `stopped` cannot automatically restart in version 0.1.0.

A new Core instance is required for a fresh lifecycle.

## 3. Module Lifecycle

Each module will support a lifecycle contract.

Conceptual interface:

```ts
export interface LumiModule {
  id: string;
  dependencies?: string[];

  initialize(context: ModuleContext): void;

  shutdown?(): void;
}
```

The `ModuleContext` will provide controlled access to shared runtime services.

Modules must not create unmanaged global resources.

### Module States

| State | Description |
|---|---|
| registered | Module is registered |
| initializing | Initialization is in progress |
| initialized | Initialization completed |
| failed | Initialization failed |
| stopping | Cleanup is in progress |
| stopped | Cleanup completed |
| skipped | Required dependency is unavailable |

## 4. Dependency Management

Modules may declare dependencies using module IDs.

Example:

```ts
{
  id: "player",
  dependencies: ["platform", "event-bus"]
}
```

Rules:

1. A dependency must be registered before startup.
2. A module cannot initialize if a required dependency failed.
3. Missing dependencies must be reported.
4. Circular dependencies must be rejected.
5. Modules must initialize in dependency order.
6. Independent modules should continue when another optional module fails.

The registry must validate the complete dependency graph before initializing modules.

## 5. Startup Sequence

The intended startup sequence:

1. Validate module registrations.
2. Validate dependency graph.
3. Resolve initialization order.
4. Set Core state to `starting`.
5. Initialize modules in dependency order.
6. Record each module result.
7. Determine final Core state.
8. Publish startup diagnostics.

A module initialization failure must not automatically terminate unrelated modules.

Required dependency failures must prevent dependent modules from initializing.

## 6. Shutdown Sequence

Shutdown should execute in reverse initialization order.

Example:

If startup order is:

1. Event Bus
2. Platform
3. Player
4. World

Shutdown order should be:

1. World
2. Player
3. Platform
4. Event Bus

Rules:

- Only initialized modules receive shutdown calls.
- A module cleanup failure must not prevent other modules from shutting down.
- All cleanup errors must be recorded.
- Shutdown must not execute twice.
- Core must reach `stopped` only after cleanup attempts finish.

## 7. Runtime Resource Ownership

Every module must own and release its runtime resources.

Examples include:

- Event subscriptions.
- Scheduled callbacks.
- Runtime observers.
- Temporary state.
- Module-specific service handles.

The lifecycle context should eventually expose a resource manager.

Conceptual API:

```ts
export interface ModuleContext {
  resources: {
    add(cleanup: () => void): void;
    cleanup(): void;
  };
}
```

A module should register cleanup functions immediately after creating a resource.

Cleanup should execute in reverse registration order.

The resource manager must isolate cleanup errors and report them to Core diagnostics.

## 8. Event Bus Integration

Event subscriptions created by a module should belong to that module's resource scope.

When a module shuts down:

- Its subscriptions should be removed.
- Other modules' subscriptions must remain active.
- Listener cleanup failures must be reported.
- Event Bus shutdown should happen after dependent modules have cleaned up.

The Event Bus must not silently retain subscriptions owned by stopped modules.

## 9. Failure Handling

The lifecycle system must distinguish:

- Module initialization failure.
- Required dependency failure.
- Optional module failure.
- Module cleanup failure.
- Core startup failure.
- Core shutdown failure.

Failure handling rules:

1. Preserve the original error.
2. Record the affected module ID.
3. Continue independent module initialization where safe.
4. Continue remaining cleanup after an individual cleanup failure.
5. Do not automatically retry failed modules.
6. Never mark a module initialized if initialization did not complete.

## 10. Diagnostics

Core diagnostics should eventually include:

- Core lifecycle state.
- Startup timestamp.
- Shutdown timestamp.
- Module initialization order.
- Module shutdown order.
- Module states.
- Dependency failures.
- Cleanup failures.
- Active resource counts.
- Last lifecycle error.

Diagnostics must avoid exposing API secrets or sensitive user data.

## 11. Compatibility Requirements

The lifecycle implementation must:

- Use APIs supported by the target Minecraft Bedrock scripting environment.
- Avoid relying on Dedicated Server-only networking APIs.
- Avoid assuming that a floating UI overlay is supported.
- Keep platform-specific behavior behind adapters.
- Avoid unnecessary polling.
- Avoid blocking the Minecraft runtime.

## 12. Testing Requirements

Automated tests must cover:

- Valid dependency ordering.
- Missing dependency detection.
- Circular dependency rejection.
- Required dependency failure.
- Optional module failure.
- Reverse shutdown ordering.
- Duplicate shutdown prevention.
- Resource cleanup ordering.
- Cleanup error isolation.
- Event subscription cleanup.
- Diagnostic accuracy.

Actual Minecraft Android testing remains a separate requirement.

## 13. Implementation Plan

The design should be implemented in small steps:

1. Define lifecycle types and contracts.
2. Add dependency metadata and validation.
3. Implement dependency-aware initialization.
4. Add module resource ownership.
5. Add module shutdown support.
6. Integrate Event Bus cleanup.
7. Add Core shutdown orchestration.
8. Add lifecycle diagnostics.
9. Add automated tests.

## 14. Current Status

**Design:** Defined  
**Implementation:** Pending  
**Automated validation:** Pending  
**Minecraft Android validation:** Pending

---

## 15. Final Principle

Every runtime resource must have a clear owner, every module must have a predictable lifecycle, and every failure must remain observable.

LUMI must never report a clean shutdown when resources are known to remain active.
```

**Commit message:**
```text
docs: define runtime lifecycle architecture
```

Kalau sudah, berikutnya **15B.3C: Lifecycle Contract Types**, mulai mengubah rancangan ini menjadi fondasi TypeScript.
