
# LUMI Runtime Lifecycle Audit

**Document:** Runtime Lifecycle Audit  
**Version:** 0.1.0  
**Status:** Source audit completed  
**Scope:** Behavior Pack runtime lifecycle  
**Project:** LUMI

---

## 1. Purpose

This document records the current runtime lifecycle implementation and identifies gaps that should be addressed before expanding the addon runtime.

The audit covers:

- Bootstrap lifecycle
- Core lifecycle
- Module registration and initialization
- Event Bus lifecycle
- Player and world module behavior
- Error handling
- Shutdown and cleanup readiness

This is a source-code audit. It does not represent successful in-game testing.

## 2. Current Runtime Architecture

The current startup flow is:

1. Minecraft world load event triggers bootstrap.
2. Bootstrap prevents duplicate initialization.
3. Platform is marked as world-ready.
4. Runtime capability checks are executed.
5. Core modules are registered.
6. LUMI Core initializes registered modules.
7. Bootstrap records the resulting state.
8. Diagnostics are written to the console.

Primary source files:

- `addon/behavior_pack/src/main.ts`
- `addon/behavior_pack/src/core/bootstrap-state.ts`
- `addon/behavior_pack/src/core/lumi-core.ts`
- `addon/behavior_pack/src/core/initialization-state.ts`
- `addon/behavior_pack/src/core/module-registry.ts`
- `addon/behavior_pack/src/core/event-bus.ts`
- `addon/behavior_pack/src/core/register-modules.ts`

## 3. Audit Findings

### 3.1 Bootstrap Lifecycle

**Source:** `src/main.ts` and `src/core/bootstrap-state.ts`

Current behavior:

- Uses explicit bootstrap states.
- Prevents duplicate startup attempts.
- Records start and completion timestamps.
- Records the last startup error.
- Distinguishes ready, partial, and failed states.

Finding:

The bootstrap catch block can call `fail()` after the bootstrap has already completed. Since `fail()` only accepts the starting state, this can produce a second error and hide the original exception.

Status: Implemented with a known error-handling gap.

### 3.2 Core Lifecycle

**Source:** `src/core/lumi-core.ts`

Current behavior:

- Starts from idle.
- Rejects module registration after startup.
- Initializes the module registry.
- Records ready, partial, or failed state.
- Exposes initialization snapshots and diagnostics.

Finding:

Core currently supports startup but does not expose a formal shutdown lifecycle.

There is no explicit mechanism for stopping modules or cleaning up their resources.

Status: Startup implemented; shutdown pending.

### 3.3 Module Registry

**Source:** `src/core/module-registry.ts`

Current behavior:

- Registers modules using unique IDs.
- Validates module IDs.
- Initializes modules in registration order.
- Records initialized and failed states.
- Continues initialization after an individual module failure.

Findings:

- No dependency declaration or dependency validation.
- No shutdown hook.
- No module cleanup tracking.
- No explicit distinction between optional and required modules.
- Initialization is synchronous.

Status: Basic registry implemented; lifecycle management incomplete.

### 3.4 Event Bus

**Source:** `src/core/event-bus.ts`

Current behavior:

- Supports typed event payloads.
- Supports subscription and unsubscription.
- Supports event emission.
- Supports clearing listeners.
- Isolates listener exceptions.
- Provides listener count diagnostics.

Finding:

The Event Bus has basic lifecycle controls, but there is no central ownership model connecting subscriptions to module lifecycles.

A module could leave subscriptions active after its intended lifetime.

Status: Basic event lifecycle implemented; module cleanup integration pending.

### 3.5 Player Module

**Source:** `src/core/modules/player.module.ts`

Current behavior:

- Reads player identity.
- Reads player position and dimension snapshots.
- Updates the `player.read` capability.
- Logs the initial snapshot.

Finding:

The module performs an initialization-time read only.

It does not yet provide a scheduled or event-driven refresh lifecycle for player data.

Status: Initial runtime integration implemented; continuous updates pending.

### 3.6 World Module

**Source:** `src/core/modules/world.module.ts`

Current behavior:

- Uses an injectable world adapter.
- Checks source availability.
- Reads an environment snapshot when available.
- Keeps runtime capability marked as unverified.

Finding:

The module still does not have a verified Minecraft runtime environment source.

Status: Source-injected foundation implemented; runtime integration pending.

## 4. Lifecycle Gaps

| Area | Current state | Required improvement |
|---|---|---|
| Bootstrap | Implemented | Harden post-completion error handling |
| Core startup | Implemented | Add shutdown lifecycle |
| Module registry | Basic | Add dependency and cleanup management |
| Event Bus | Basic | Add lifecycle-owned subscriptions |
| Player refresh | Initial read | Add safe refresh mechanism |
| World refresh | Injected source | Verify runtime source |
| Cleanup | Not implemented | Define cleanup contracts |
| In-game validation | Pending | Test on target Android version |

## 5. Recommended Lifecycle Model

The next lifecycle design should distinguish:

- `idle`
- `starting`
- `ready`
- `partial`
- `stopping`
- `stopped`
- `failed`

Module lifecycle should eventually support:

- Registration
- Dependency validation
- Initialization
- Runtime operation
- Shutdown
- Cleanup
- Diagnostic reporting

A module should not be considered fully stopped until its owned resources have been released or explicitly reported as unresolved.

## 6. Safety Requirements

Future lifecycle implementation must:

1. Prevent duplicate startup.
2. Prevent duplicate shutdown.
3. Avoid initializing modules with failed required dependencies.
4. Isolate individual module failures.
5. Avoid hiding the original startup or shutdown error.
6. Track subscriptions and scheduled tasks owned by modules.
7. Avoid unsafe automatic retries.
8. Preserve diagnostics when cleanup fails.
9. Avoid assuming an unavailable Minecraft API exists.
10. Keep runtime capability states honest.

## 7. Testing Requirements

Future automated tests should cover:

- Normal startup.
- Partial startup.
- Failed startup.
- Duplicate startup prevention.
- Shutdown from ready state.
- Shutdown from partial state.
- Duplicate shutdown prevention.
- Module cleanup.
- Dependency failure.
- Event subscription cleanup.
- Cleanup failure isolation.
- Bootstrap error handling after completion.

Automated tests do not replace actual Minecraft Android testing.

## 8. Current Limitations

The audit does not establish:

- Successful in-game addon loading.
- Verified Android UI overlay support.
- Verified cloud connectivity.
- Verified periodic player updates.
- Verified world environment integration.
- Verified cleanup of Minecraft runtime subscriptions.

These remain separate validation tasks.

## 9. Conclusion

LUMI currently has a functional source-level startup foundation with bootstrap state tracking, core initialization, module registration, diagnostics, and a basic Event Bus.

The next engineering priority is to establish a formal runtime lifecycle contract before adding more modules that create long-lived subscriptions, scheduled tasks, or other runtime resources.

**Audit result:** Source audit completed. Lifecycle improvements required.
