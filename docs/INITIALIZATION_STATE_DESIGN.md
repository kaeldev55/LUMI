
# LUMI Initialization State Design

> **Document:** 15B.2A
> **Project:** LUMI | Minecraft AI Assistant
> **Version:** 0.1.0
> **Status:** Design Specification

---

## 1. Purpose

This document defines the initialization state model for the LUMI addon runtime.

The objective is to make startup behavior predictable, observable, and safe when initialization succeeds or fails.

This document describes the intended design. It does not claim that the implementation is complete.

## 2. Design Goals

The initialization system must:

- Track the actual startup state.
- Prevent duplicate initialization.
- Prevent premature success states.
- Preserve initialization failure information.
- Avoid duplicate event subscriptions.
- Support controlled retry after recoverable failures.
- Keep module initialization order deterministic.
- Expose useful diagnostics.

## 3. Initialization States

The proposed state model:

| State | Description |
|---|---|
| idle | Initialization has not started |
| starting | Initialization is running |
| ready | All required startup operations completed |
| partial | Startup completed with non-critical module failures |
| failed | Startup could not complete |
| retrying | A controlled retry is running |

## 4. State Transition Rules

```text
idle
 |
 v
starting
 |
 +-------> ready
 |
 +-------> partial
 |
 +-------> failed
               |
               v
            retrying
               |
         +-----+-----+
         v           v
       ready       failed
```

Invalid transitions must be rejected.

A successful state must only be assigned after the corresponding initialization operations finish.

## 5. Duplicate Initialization Protection

The runtime must prevent multiple simultaneous startup operations.

Requirements:

- Track the active initialization operation.
- Return or reuse the active operation when initialization is already running.
- Avoid starting duplicate module initialization.
- Avoid duplicate event subscriptions.
- Do not mark initialization complete before successful startup.

## 6. Failure Handling

When initialization fails:

1. Record the failure.
2. Preserve relevant diagnostics.
3. Update the core state.
4. Prevent unsafe duplicate initialization.
5. Identify whether retry is safe.
6. Avoid reporting false success.

Recoverable and non-recoverable failures must be distinguishable.

## 7. Retry Policy

Retry must be controlled.

Requirements:

- No unlimited automatic retry loop.
- Retry only after the previous operation has settled.
- Prevent duplicate module side effects.
- Do not retry modules that are not safe to initialize again.
- Define retry limits.
- Record retry attempts.

A retry mechanism must not be introduced until module side-effect behavior is understood.

## 8. Event Subscription Safety

Runtime event subscriptions must be registered in a controlled manner.

Requirements:

- Register each required listener once.
- Avoid registering listeners from repeated initialization calls.
- Keep subscription ownership explicit.
- Provide cleanup when the platform API supports it.
- Do not assume every Minecraft event subscription can be removed.

## 9. Diagnostics

Initialization diagnostics should expose:

- Current state.
- Startup attempt count.
- Last successful startup timestamp.
- Last failure information.
- Failed module identifiers.
- Retry count.

Diagnostic output must not expose credentials or sensitive information.

## 10. Compatibility Requirements

The implementation must preserve:

- Existing module identifiers.
- Existing module registration behavior.
- Existing diagnostics interfaces where practical.
- Existing Behavior Pack entry point.
- Minecraft Android compatibility.

Do not introduce unsupported platform APIs.

## 11. Testing Requirements

Automated tests must cover:

- Initial idle state.
- Successful startup.
- Partial startup.
- Failed startup.
- Duplicate startup calls.
- Concurrent initialization attempts.
- Failure state preservation.
- Retry behavior when implemented.
- Duplicate event subscription prevention.

Tests must distinguish mocked runtime behavior from actual Minecraft runtime behavior.

## 12. Implementation Boundary

This document defines the desired state model.

It does not establish that:

- Retry is already implemented.
- All modules are safe to initialize repeatedly.
- All event subscriptions support cleanup.
- Minecraft Android runtime behavior has been verified.

Implementation must be introduced incrementally after inspecting the existing core lifecycle.

---

**Document Owner:** LUMI Project  
**Roadmap Reference:** 15B.2A  
**Next Task:** 15B.2B Initialization State Implementation
