
# LUMI Integration Guide

> **Document:** 15A.7E  
> **Project:** LUMI | Minecraft AI Assistant  
> **Version:** 0.1.1  
> **Status:** Corrected Implementation Reference

---

## 1. Purpose

This document describes how LUMI components integrate with each other based on the current repository implementation.

It covers:

- Minecraft Behavior Pack and Resource Pack.
- TypeScript addon architecture.
- Core module registration and initialization.
- Platform capability management.
- Player and world data integration.
- Backend HTTP API.
- AI provider integration.
- Shared contracts.
- Testing and platform limitations.

This document distinguishes implemented functionality from planned, source-injected, and unverified functionality.

## 2. System Architecture

LUMI follows a local-first architecture.

```text
Minecraft Bedrock Android
          |
          v
   Behavior Pack
          |
          v
     LUMI Core
          |
    +-----+------+
    |            |
    v            v
  Modules    Platform Layer
    |            |
    +------+-----+
           |
           v
    Local Services
           |
           | Future validated transport
           v
      LUMI Backend
           |
    +------+------+
    |             |
    v             v
  Sessions    AI Provider
    |
    v
 World Context
```

The Resource Pack provides visual resources and is separate from the Behavior Pack runtime logic.

Important platform boundaries:

- The backend is a separate Node.js service.
- Android single-player cloud transport is not verified.
- Floating UI compatibility is not verified.
- Local addon functionality must not depend on cloud AI availability unless explicitly required.

This diagram describes logical architecture, not a fully operational end-to-end connection.

## 3. Repository Components

| Component | Responsibility |
|---|---|
| `backend/` | Express HTTP API and cloud services |
| `addon/behavior_pack/` | Minecraft Script API runtime |
| `addon/resource_pack/` | Visual resources and interface assets |
| `docs/` | Architecture, contracts, and integration documentation |
| Shared contracts | Data, API, error, and security specifications |

The actual repository tree is the source of truth for file locations.

## 4. Addon Core Architecture

### 4.1 Core Runtime

The addon core is implemented through:

- `addon/behavior_pack/src/core/lumi-core.ts`
- `addon/behavior_pack/src/core/module-registry.ts`
- `addon/behavior_pack/src/core/register-modules.ts`

`LumiCore` manages module registration, startup, state, and diagnostics.

Current core states:

| State | Meaning |
|---|---|
| `idle` | Core has not started |
| `starting` | Core startup is in progress |
| `ready` | Registered modules initialized without reported failures |
| `partial` | At least one module failed initialization |
| `failed` | Core startup encountered an unexpected failure |

### 4.2 Module Registry

The current module contract is:

```ts
interface LumiModule {
  id: string;
  initialize: () => void;
}
```

The registry currently supports:

- Module ID validation.
- Duplicate module rejection.
- Module registration.
- Sequential initialization.
- Initialization failure tracking.
- Module status reporting.
- Module diagnostics.

Module identifiers must match:

`^[a-z0-9_-]{2,40}$`

Current module statuses:

- `registered`
- `initialized`
- `failed`

Important implementation limitation:

The current module interface does not yet implement:

- Declared module dependencies.
- Capability requirements in the module contract.
- An asynchronous initialization lifecycle.
- A module shutdown callback.
- Automatic dependency ordering.

These are potential future improvements, not current guarantees.

### 4.3 Core Module Registration

The current registration function registers:

1. Core diagnostics.
2. Event bus.
3. Logger.
4. Configuration.
5. Platform.
6. Player.
7. World.

Registration order is defined in:

`addon/behavior_pack/src/core/register-modules.ts`

Modules must be registered before `LumiCore.start()`.

Registration after startup is rejected.

## 5. Event Integration

The addon includes an event bus foundation.

Relevant source files:

- `addon/behavior_pack/src/core/event-bus.ts`
- `addon/behavior_pack/src/core/event-bus-instance.ts`
- `addon/behavior_pack/src/core/modules/event-bus.module.ts`

Modules may use the shared event system for internal communication.

Integration requirements:

- Use documented event identifiers.
- Define event payload structures.
- Validate incoming payloads.
- Avoid undocumented event dependencies.
- Handle listener failures safely.
- Avoid uncontrolled event loops.

The event bus foundation does not automatically mean that every planned LUMI feature already publishes or consumes events.

## 6. Platform Capability Integration

### 6.1 Capability Registry

Relevant source files:

- `addon/behavior_pack/src/platform/capability-registry.ts`
- `addon/behavior_pack/src/platform/default-capabilities.ts`
- `addon/behavior_pack/src/platform/runtime-capability-detector.ts`
- `addon/behavior_pack/src/platform/platform-adapter.ts`

Capabilities are tracked separately from module initialization.

Supported capability states:

| State | Meaning |
|---|---|
| `available` | Capability is currently considered available |
| `unavailable` | Capability is unavailable |
| `unverified` | Capability has not been validated |

### 6.2 Current Default Capabilities

| Capability | Default Status |
|---|---|
| `world.events` | Available |
| `player.read` | Unverified before player module initialization |
| `world.read` | Unverified |
| `navigation` | Unverified |
| `cloud.transport` | Unavailable |
| `ui.floating-overlay` | Unverified |

The player module updates `player.read` after successfully reading player identity and position.

The world module keeps `world.read` unverified because its current source is not connected to a verified Minecraft environment source.

### 6.3 Runtime Detection

`RuntimeCapabilityDetector` executes explicitly supplied probes and updates the capability registry.

A capability probe must not be interpreted as proof of complete feature integration.

A successful API-surface check only confirms the specific condition tested by that probe.

## 7. Player Data Integration

Relevant source files:

- `addon/behavior_pack/src/player/player-types.ts`
- `addon/behavior_pack/src/player/player-directory.ts`
- `addon/behavior_pack/src/player/player-snapshot.ts`
- `addon/behavior_pack/src/player/player-vitals.ts`
- `addon/behavior_pack/src/player/player-inventory.ts`
- `addon/behavior_pack/src/core/modules/player.module.ts`

### 7.1 Player Identity

The player directory reads player references through:

`world.getAllPlayers()`

It validates:

- Player identifier.
- Player name.
- Duplicate identifiers.
- Snapshot timestamp.

### 7.2 Player Position

The player snapshot service reads:

- Player identifier.
- Player name.
- Position coordinates.
- Dimension identifier.
- Capture timestamp.

The current player module connects this service to the Minecraft player source.

### 7.3 Player Vitals and Inventory

Player vitals and inventory have service structures and validation logic.

Their runtime sources have not been verified as connected.

They must not be presented as live Minecraft data until a validated runtime source is implemented.

### 7.4 Current Player Data Status

| Data | Status |
|---|---|
| Player identity | Runtime integrated |
| Player directory | Runtime integrated |
| Player position | Runtime integrated |
| Player dimension | Runtime integrated |
| Player vitals | Source-injected |
| Player inventory | Source-injected |

Runtime integration does not replace actual in-game testing.

## 8. World Data Integration

Relevant source files:

- `addon/behavior_pack/src/world/world-types.ts`
- `addon/behavior_pack/src/world/world-environment.ts`
- `addon/behavior_pack/src/world/world-runtime-adapter.ts`
- `addon/behavior_pack/src/core/modules/world.module.ts`

The world environment service validates supplied snapshots.

The current `WorldRuntimeAdapter` requires an injected source.

When no source is supplied, the adapter reports that its runtime source is unavailable.

The world module does not claim that live environment integration is complete.

Current status:

| Data | Status |
|---|---|
| Environment data structures | Implemented |
| Environment validation | Implemented |
| Runtime adapter | Implemented |
| Injected source support | Implemented |
| Connected Minecraft environment source | Not verified |
| Live biome information | Not verified |
| Live weather information | Not verified |
| Live world time | Not verified |

No environment data should be fabricated when the source is unavailable.

## 9. Backend Integration

### 9.1 Backend Architecture

The backend uses:

- Node.js.
- TypeScript.
- Express.
- AI provider adapter.
- Session service.
- Context service.
- Rate limiting.
- Usage quotas.
- Request tracking.
- Central error handling.

Main entry point:

`backend/src/server.ts`

### 9.2 Available API Routes

The current API prefix is:

`/v1`

| Endpoint | Method | Responsibility |
|---|---|---|
| `/` | GET | Backend status |
| `/v1/health` | GET | Health information |
| `/v1/chat` | POST | AI chat |
| `/v1/sessions` | POST | Create session |
| `/v1/sessions/:id` | GET | Retrieve session |
| `/v1/sessions/:id` | DELETE | Delete session |
| `/v1/context/:sessionId` | GET | Retrieve world context |
| `/v1/context/:sessionId` | POST | Submit world context |
| `/v1/context/:sessionId` | DELETE | Delete world context |

Exact request and response structures are defined in:

`docs/API_CONTRACT.md`

### 9.3 Backend Request Requirements

Current backend constraints include:

| Setting | Value |
|---|---|
| API prefix | `/v1` |
| Request body limit | 16 KB |
| Chat message limit | 2,000 characters |
| World context limit | 8 KB |
| Context lifetime | 60 seconds |
| Session lifetime | 2 hours |
| Session history | 20 messages |
| Maximum sessions | 1,000 |

Client IDs are client-controlled identifiers, not authentication credentials.

Session ownership validation relies on the supplied client identifier.

### 9.4 Backend Responsibilities

The backend is responsible for:

- Request validation.
- Session management.
- Context validation and storage.
- Rate limiting.
- Daily quotas.
- AI provider configuration.
- Provider request handling.
- Error normalization.
- Request tracking.

The addon must never contain a privileged AI provider API key.

## 10. Addon-to-Backend Communication

The intended communication sequence is:

1. Prepare a request.
2. Validate request data.
3. Establish a supported transport.
4. Send the request.
5. Validate the HTTP response.
6. Validate the response envelope.
7. Handle structured errors.
8. Return a result to the calling module.

### Current Implementation Boundary

The backend HTTP API is implemented.

However, a supported transport from the standard Minecraft Bedrock Android single-player environment has not been established.

`@minecraft/server-net` is not available as a general networking solution for the normal Android client.

Therefore:

- Do not claim direct addon-to-backend communication works.
- Do not embed provider credentials in the addon.
- Do not assume a companion application can automatically read Minecraft world state.
- Do not treat a successful backend test as proof of Android connectivity.

A separate transport architecture must be designed, implemented, and tested before cloud integration can be marked complete.

## 11. AI Provider Integration

The backend owns provider configuration and communication.

Relevant source files:

- `backend/src/ai/model.service.ts`
- `backend/src/ai/provider.adapter.ts`
- `backend/src/ai/prompt.builder.ts`

The provider adapter handles:

- Provider request construction.
- Authorization.
- Request timeout.
- HTTP failure handling.
- Network failure handling.
- Response validation.
- Error classification.

The addon communicates with the backend API contract, not directly with privileged provider credentials.

## 12. Shared Integration Contracts

The following documents define the shared boundaries:

| Document | Responsibility |
|---|---|
| `API_CONTRACT.md` | HTTP endpoints and envelopes |
| `DATA_CONTRACT.md` | Shared data structures |
| `ERROR_CONTRACT.md` | Error codes and handling |
| `SECURITY_CONTRACT.md` | Trust boundaries and security requirements |
| `INTEGRATION_GUIDE.md` | Cross-component integration |

All implementation changes affecting shared boundaries must be reflected in the relevant contracts.

If implementation behavior differs from documentation, investigate the source and correct the documentation or implementation accordingly.

## 13. AI Action Integration

AI-generated suggestions must not receive unrestricted execution privileges.

The planned action flow is:

```text
User Request
     |
     v
AI Suggestion
     |
     v
Registered Action
     |
     v
Argument Validation
     |
     v
Permission Check
     |
     v
Capability Check
     |
     v
Execution Handler
     |
     v
Structured Result
```

Requirements:

- Only registered actions may execute.
- Every action must have a defined schema.
- Arguments must be validated.
- Required capabilities must be checked.
- Unknown action identifiers must be rejected.
- Execution timeouts must be enforced.
- Arbitrary AI-generated code must never execute.

The full action execution system is a future implementation task.

## 14. Integration Failure Handling

Every integration boundary must handle failure safely.

Examples:

- Module initialization failure.
- Invalid module identifier.
- Missing runtime source.
- Unavailable platform capability.
- Invalid player data.
- Invalid world data.
- Backend unavailable.
- Provider timeout.
- Expired session.
- Invalid API response.

Use structured errors and the shared Error Contract.

A failed integration must never silently produce fabricated success data.

## 15. Integration Testing Strategy

Testing must distinguish automated validation from actual platform verification.

### Stage 1: Static Validation

- TypeScript compilation.
- Module import validation.
- Manifest validation.
- Shared type validation.
- Repository consistency.

### Stage 2: Automated Module Testing

- Module registration.
- Duplicate registration rejection.
- Module ID validation.
- Initialization behavior.
- Initialization failure handling.
- Capability registry behavior.
- Event bus behavior.
- Player and world service validation.

### Stage 3: Backend Contract Testing

- API request validation.
- Response envelope validation.
- Error response validation.
- Context payload validation.
- Session ownership.
- Rate-limit behavior.
- Quota enforcement.

### Stage 4: Minecraft Runtime Testing

On the target Android device:

- Load the Behavior Pack.
- Verify script initialization.
- Verify core startup.
- Verify module diagnostics.
- Verify player identity access.
- Verify player position access.
- Inspect runtime errors.
- Verify supported Script API behavior.

### Stage 5: UI Testing

Only after UI implementation:

- Validate Resource Pack compatibility.
- Validate dialog behavior.
- Validate touch interaction.
- Validate layout scaling.
- Validate Android runtime stability.
- Test floating overlay only if a supported implementation exists.

### Stage 6: Cloud Transport Testing

Only after a supported Android transport has been implemented:

- Verify backend connectivity.
- Verify request handling.
- Verify response handling.
- Verify timeout behavior.
- Verify offline behavior.
- Verify reconnect behavior.
- Verify quota and rate-limit handling.

Passing CI does not replace Minecraft runtime testing.

## 16. Current Integration Status

| Integration Area | Status |
|---|---|
| Backend foundation | Implemented |
| Backend API routes | Implemented |
| Backend session service | Implemented |
| Backend context service | Implemented |
| Provider adapter | Implemented |
| Addon core | Implemented |
| Module registry | Implemented |
| Core module registration | Implemented |
| Event bus foundation | Implemented |
| Logger and configuration modules | Implemented |
| Platform capability registry | Implemented |
| Player identity runtime source | Integrated |
| Player position runtime source | Integrated |
| Player vitals runtime source | Not verified |
| Player inventory runtime source | Not verified |
| World environment runtime source | Not verified |
| Shared contracts | Documented |
| AI action execution | Not completed |
| Android cloud transport | Unverified |
| Floating overlay | Unverified |
| Full end-to-end integration | Not completed |
| In-game Android testing | Not completed |

## 17. Integration Rules

All future integrations must follow these rules:

1. Follow the current shared contracts.
2. Validate data at module boundaries.
3. Respect capability availability.
4. Preserve structured errors.
5. Protect provider credentials.
6. Avoid undocumented dependencies.
7. Keep local functionality independent where possible.
8. Test on the actual target platform.
9. Update documentation when implementation changes.
10. Never mark an untested capability as verified.
11. Do not confuse service structures with live runtime integration.
12. Do not confuse backend availability with addon connectivity.

## 18. Next Development Stage

With the 15A contract correction stage complete, the project can proceed to the next major implementation phase.

The next phase should prioritize:

- Addon runtime stability.
- Module lifecycle improvements where necessary.
- Runtime data source validation.
- LUMI interface foundations.
- Android platform compatibility.
- A viable cloud transport architecture.

All work must preserve the local-first architecture and the distinction between implemented and unverified features.

---

**Document Owner:** LUMI Project  
**Roadmap Reference:** 15A.7E  
**Previous Document:** 15A.7D Security Contract Correction  
**Next Major Phase:** 15B Addon Foundation
