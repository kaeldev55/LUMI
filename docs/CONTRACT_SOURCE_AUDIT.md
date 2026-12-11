LUMI Contract Source Audit

Document: 15A.7A
Project: LUMI | Minecraft AI Assistant
Version: 0.1.0
Status: Source Audit
Scope: API, Data, Error, Security Contracts

---

1. Purpose

This document records the comparison between LUMI's existing integration contracts and the actual source implementation.

The objective is to:

- Identify documentation inconsistencies.
- Record verified implementation behavior.
- Identify missing contract details.
- Prevent planned features from being described as implemented.
- Establish a reliable source of truth for future integration work.

2. Audit Sources

The audit reviewed the following implementation areas:

Backend

- "backend/src/server.ts"
- "backend/src/api/chat.routes.ts"
- "backend/src/api/context.routes.ts"
- "backend/src/api/session.routes.ts"
- "backend/src/api/response.ts"
- "backend/src/api/health.routes.ts"
- "backend/src/services/context.service.ts"
- "backend/src/services/session.service.ts"
- "backend/src/services/quota.service.ts"
- "backend/src/security/rate-limit.middleware.ts"
- "backend/src/security/quota.middleware.ts"
- "backend/src/ai/provider.adapter.ts"
- "backend/src/config/env.ts"

Addon

- "addon/behavior_pack/src/player/player-types.ts"
- "addon/behavior_pack/src/player/player-vitals.ts"
- "addon/behavior_pack/src/player/player-inventory.ts"
- "addon/behavior_pack/src/world/world-types.ts"
- "addon/behavior_pack/src/world/world-environment.ts"
- "addon/behavior_pack/src/world/world-runtime-adapter.ts"

3. Verified Implementation

3.1 API

Feature| Verified Behavior
API prefix| "/v1"
Client ID| 8–64 characters, alphanumeric, underscore, hyphen
Session ID header| Optional UUID v4 validation
Chat message| Maximum 2,000 characters
Request body| Maximum 16 KB
World context| Maximum 8 KB
Context lifetime| 60 seconds
Session lifetime| 2 hours
Session message history| Maximum 20 messages
Maximum sessions| 1,000
Storage| In-memory

3.2 Rate Limits and Quotas

The current rate limiter enforces:

- Maximum 10 requests per minute per client ID.
- A 60-second rate-limit window.
- In-memory tracking.
- Maximum 10,000 tracked client identifiers.

The chat quota defaults are:

Configuration| Default
Daily client quota| 20
Global daily quota| 500

Both quota values are configurable through environment variables.

The quota middleware is applied to chat requests. The rate limiter is also used by session and context routes.

These controls are not authentication. Client identifiers remain client-controlled.

3.3 Session Behavior

The session service:

- Creates UUID-based session identifiers.
- Associates sessions with client identifiers.
- Validates ownership before access.
- Refreshes expiration after messages are stored.
- Removes older messages beyond the configured history limit.
- Removes expired sessions.
- Attempts to evict the oldest session not currently queued when capacity is reached.

A capacity error occurs when no eligible session can be evicted.

3.4 Context Behavior

The context service:

- Stores context by session identifier.
- Uses a 60-second TTL.
- Enforces an 8 KB serialized context limit.
- Clones stored and returned context data.
- Removes expired context during service operations.

The context route also verifies session ownership before accepting or returning context.

3.5 Addon Data

Verified source classifications:

Data| Implementation
Player identity| Runtime integrated
Player directory| Runtime integrated
Player position| Runtime integrated
Player vitals| Source-injected
Player inventory| Source-injected
World environment| Source-injected
World environment runtime adapter| Requires an injected source

Source-injected data must not be presented as live Minecraft information.

4. Documentation Findings

4.1 API Contract

Status: Mostly consistent

Verified:

- API prefix and endpoint structure.
- Client identifier format.
- Session and context ownership checks.
- Chat message limit.
- Context size and lifetime.
- Session lifetime and message history.
- Default daily quotas.

Documentation improvements required:

1. Add the 10 requests-per-minute rate limit.
2. Document the 16 KB HTTP request body limit.
3. Explain session eviction behavior at capacity.
4. Clarify that the daily quota applies to chat requests.
5. Keep the distinction between client identifier validation and authentication.

4.2 Data Contract

Status: Mostly consistent

Verified:

- Player snapshot structures.
- Vitals calculations and validation.
- Inventory item validation.
- World environment structures.
- Backend context structure.
- Context data mapping.
- Runtime-integrated versus source-injected classifications.

No major structural contradiction was identified in the reviewed files.

The source-injected status of vitals, inventory, and environment must remain explicit.

4.3 Error Contract

Status: Incomplete

The current contract does not list every error code present in the implementation.

Additional codes identified:

Code| HTTP Status| Source
"RATE_LIMIT_EXCEEDED"| 429| Rate limit middleware
"USER_LIMIT_REACHED"| 429| Quota service
"GLOBAL_LIMIT_REACHED"| 429| Quota service
"AI_PROVIDER_CONFIGURATION_ERROR"| 503| Chat route
"AI_PROVIDER_NETWORK_ERROR"| 502| Provider adapter
"AI_PROVIDER_HTTP_ERROR"| 502| Provider adapter
"AI_PROVIDER_INVALID_RESPONSE"| 502| Provider adapter
"CHAT_REQUEST_STATE_ERROR"| 500| Chat route
"SESSION_CREATION_FAILED"| 500| Session route
"INVALID_JSON"| 400| Error middleware
"PAYLOAD_TOO_LARGE"| 413| Error middleware
"INTERNAL_SERVER_ERROR"| 500| Error middleware

The existing contract should distinguish actual implementation errors from recommended future addon errors.

4.4 Security Contract

Status: Consistent with reviewed implementation

Verified security limitations:

- Client IDs are not authentication.
- Session and context data use in-memory storage.
- Quota and rate-limit state are in-memory.
- Provider credentials are configured on the backend.
- Client-reported world context is not independently verified.
- Android cloud transport remains unverified.
- AI action execution must remain restricted to registered handlers.

No claim of production security certification is made by this audit.

5. Known Implementation Limitations

The following limitations remain relevant:

1. Client-controlled identifiers can be changed or spoofed.
2. In-memory state is lost after backend restart.
3. In-memory state is not shared across backend instances.
4. The addon has no verified Android single-player cloud transport.
5. Player vitals and inventory are not connected to a verified runtime source.
6. World environment data is not connected to a verified runtime source.
7. Floating overlay compatibility is not verified.
8. End-to-end Minecraft-to-backend integration is incomplete.

6. Required Follow-up Work

Task| Description| Status
15A.7A| Audit contracts against implementation| Completed
15A.7B| Correct API Contract documentation| Pending
15A.7C| Correct Error Contract documentation| Pending
15A.7D| Review Data Contract edge cases| Pending
15A.7E| Final contract consistency review| Pending

Security Contract changes should only be made if a verified discrepancy is found.

7. Audit Conclusion

The existing contracts provide a useful integration foundation, but the Error Contract and some API operational details require updates.

The reviewed source implementation remains the authority when documentation and code disagree.

No runtime capability should be marked as verified solely because its interface or service structure exists.

No source code behavior was changed during this audit.

---

Document Owner: LUMI Project
Roadmap Reference: 15A.7A
Previous Stage: 15A.6 Documentation & Contracts
Next Stage: 15A.7B API Contract Correction
