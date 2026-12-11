
# LUMI Security Contract

> **Document:** 15A.7D  
> **Project:** LUMI | Minecraft AI Assistant  
> **Version:** 0.1.1  
> **Status:** Corrected Implementation Reference

---

## 1. Purpose

This document describes the current security implementation and remaining security requirements of LUMI.

It covers:

- Backend and addon trust boundaries.
- Client identity and session ownership.
- Input validation.
- AI provider credential protection.
- Rate limits and usage quotas.
- CORS and HTTP security headers.
- Request tracking and logging.
- Context isolation.
- AI and action execution boundaries.
- Platform limitations.
- Production security requirements.

This document distinguishes implemented controls from recommendations and unverified behavior.

## 2. Security Principles

LUMI follows these principles:

1. Never trust client-provided data by default.
2. Validate external input before processing.
3. Keep provider credentials outside public addon packages.
4. Minimize sensitive data collection.
5. Separate AI-generated suggestions from executable actions.
6. Restrict operations to explicitly registered capabilities.
7. Fail safely when security checks cannot be completed.
8. Avoid exposing internal implementation details.
9. Keep security controls independent of AI instructions.
10. Document unverified security assumptions.

## 3. Trust Boundaries

```text
Minecraft Bedrock Addon
        |
        | Untrusted client input
        v
Backend HTTP API
        |
        | Validated request data
        v
Backend Services
        |
        | Controlled provider request
        v
External AI Provider
```

Additional boundaries:

- Minecraft runtime to addon modules.
- Addon modules to the action registry.
- Backend services to session and context storage.
- Backend services to external providers.
- Internal diagnostics to public API responses.

Data crossing a trust boundary must be validated before use.

## 4. Credential Protection

### Current Implementation

The AI provider configuration is read from backend environment variables:

- `LUMI_AI_PROVIDER`
- `LUMI_AI_BASE_URL`
- `LUMI_AI_API_KEY`
- `LUMI_AI_MODEL`

The provider adapter sends the API key through the provider authorization header.

The provider credential is not required by the addon API contract.

### Requirements

- AI provider API keys must remain on the backend.
- Provider credentials must never be embedded in addon source code.
- Provider credentials must never be included in Resource Packs.
- Credentials must never be committed to the public repository.
- Authorization headers must not be logged.
- Secrets must not be returned through public API responses.
- Environment configuration must be handled separately from source code.

### Public Addon Rule

The public addon must not contain a reusable privileged backend or provider secret.

A client identifier is not an authentication credential.

## 5. Client Identity and Authentication

### Current Implementation

The backend validates a supplied `x-lumi-client-id` header.

The global format validation requires:

- 8 to 64 characters.
- Letters, numbers, underscores, and hyphens.

Route-level checks also require a non-empty identifier with a maximum length of 128 characters.

The client identifier is used for:

- Session ownership.
- Rate-limit tracking.
- Per-client quota tracking.

### Security Limitations

The client identifier is supplied by the client.

It is not cryptographic authentication.

Consequences:

- A client can change its identifier.
- A client can potentially impersonate another identifier.
- Client-specific rate limits and quotas can be bypassed by changing identifiers.
- Session ownership checks do not establish a trusted real-world identity.

Do not describe the current client identifier as a secure login system.

Authentication remains a future implementation requirement.

## 6. Session Isolation

### Current Implementation

The session service:

- Generates session identifiers using UUID v4.
- Associates each session with a client identifier.
- Checks ownership before returning or modifying session data.
- Rejects missing, expired, or incorrectly owned sessions.
- Removes associated world context when a session is deleted.
- Clones stored and returned session data.

Session lifetime is two hours.

Maximum active sessions: 1,000.

Maximum stored messages per session: 20.

### Security Limitations

Session storage is currently in-memory.

Consequences:

- Session data disappears after backend restart.
- Session state is not shared automatically across backend instances.
- Session ownership relies on an untrusted client identifier.
- Session identifiers must not be treated as authentication credentials.

## 7. Context and World Data Protection

### Current Implementation

The backend validates world context before storing it.

Validation includes:

- Allowed object properties.
- Expected data types.
- Numeric ranges.
- String length limits.
- Nearby entity count.
- Position structure.
- Navigation target structure.
- Serialized context size.

Current limits:

| Property | Limit |
|---|---:|
| Context lifetime | 60 seconds |
| Serialized context size | 8 KB |
| Nearby entities | 20 |
| Dimension string | 64 characters |
| Biome and weather strings | 100 characters |
| Player health | 0 to 1,000 |
| Player hunger | 0 to 100 |
| Environment time | 0 to 24,000 |

Context is associated with a session ID.

The backend validates session ownership before context retrieval, submission, or deletion.

Stored and returned context data is cloned.

### Security Limitations

- Context storage is in-memory.
- Context does not survive backend restart.
- Client-reported world information is not independently verified.
- Context validation does not prove that the submitted information is truthful.

LUMI must not claim access to arbitrary game data, private files, or unrelated addons.

## 8. Input Validation and HTTP Protection

### Current Implementation

The backend applies the following controls:

| Control | Current Behavior |
|---|---|
| JSON parser | Strict JSON parsing |
| Request body limit | 16 KB |
| HTTP methods | GET, POST, DELETE, OPTIONS |
| Content type | JSON required for POST, PUT, PATCH |
| Client ID format | Validated when supplied |
| Session ID header | UUID v4 validation when supplied |
| Chat message | Maximum 2,000 characters |
| World context | Explicit structure validation |
| Context payload | Maximum 8 KB |

Malformed JSON returns `400 INVALID_JSON`.

Oversized request bodies return `413 PAYLOAD_TOO_LARGE`.

Unsupported methods return `405 METHOD_NOT_ALLOWED`.

Unsupported content types return `415 UNSUPPORTED_MEDIA_TYPE`.

Invalid client identifiers and session identifier headers are rejected before route processing.

### Additional Requirements

- Validate every external request.
- Reject malformed structures.
- Validate numeric ranges and string lengths.
- Reject unexpected context properties.
- Never trust AI-generated content as executable input.
- Keep validation independent of AI instructions.

## 9. CORS and HTTP Security Headers

### CORS Implementation

Allowed origins are configured using:

`LUMI_CORS_ORIGINS`

The value is interpreted as a comma-separated list of allowed origins.

Current behavior:

- Requests without an Origin header continue without CORS origin validation.
- Requests with an unlisted Origin are rejected with `403 CORS_ORIGIN_DENIED`.
- Allowed origins receive `Access-Control-Allow-Origin`.
- Allowed methods are GET, POST, DELETE, and OPTIONS.
- Allowed request headers include Content-Type and LUMI request identifiers.
- The X-Request-ID response header is exposed to allowed browser clients.
- Allowed OPTIONS requests receive HTTP 204.

CORS is a browser access policy. It is not authentication and does not protect the API against non-browser clients.

### Security Headers

The backend currently sets:

| Header | Value |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `no-referrer` |
| `Cache-Control` | `no-store` |

The Express `X-Powered-By` header is disabled.

Do not assume additional headers such as HSTS or Content-Security-Policy are implemented unless separately verified.

## 10. Rate Limits and Usage Quotas

### Rate Limiting

Current implementation:

| Setting | Value |
|---|---:|
| Window | 60 seconds |
| Maximum requests | 10 per client ID |
| Maximum tracked identifiers | 10,000 |

Rate limiting is applied to:

- Chat endpoints.
- Session endpoints.
- Context endpoints.

Exceeded limits return:

`429 RATE_LIMIT_EXCEEDED`

The response includes a `Retry-After` header.

### Daily Quotas

Current default values:

| Setting | Default |
|---|---:|
| Client daily limit | 20 |
| Global daily limit | 500 |
| Maximum tracked clients | 10,000 |

The limits can be configured through:

- `LUMI_DAILY_REQUEST_LIMIT`
- `LUMI_GLOBAL_DAILY_LIMIT`

Daily quota middleware is applied to chat requests.

Quota counters are in-memory and reset according to the backend's UTC date calculation.

### Security Limitations

- Client-controlled identifiers can be changed.
- In-memory counters are not durable.
- Counters are not shared across backend instances.
- Rate limits and quotas do not replace authentication.
- The current limits are not sufficient protection against determined abuse.

Public beta quotas should remain conservative until actual operating costs are understood.

## 11. AI and Action Security

### Current Backend Boundary

The backend sends validated chat messages and available world context to the configured AI provider.

Provider credentials remain in backend configuration.

The current chat API does not grant the AI provider direct access to Minecraft runtime operations.

### Future Action System Requirements

The action system must follow this boundary:

```text
User Request
     |
     v
AI Suggests Action
     |
     v
Registered Action
     |
     v
Schema Validation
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

1. Only registered actions may execute.
2. Every action must have a defined schema.
3. Validate arguments before execution.
4. Check permissions before execution.
5. Reject unknown action identifiers.
6. Apply execution timeouts.
7. Return structured success or failure results.
8. Never execute arbitrary AI-generated code.
9. Never allow AI output to bypass capability checks.
10. Keep unsupported operations unavailable by default.

The action execution system remains a future integration task. These requirements must not be described as fully implemented.

## 12. Module Permissions and Platform Capabilities

Each module must declare its required capabilities.

The module system must:

- Check capability availability.
- Reject unsupported operations.
- Avoid granting undeclared permissions.
- Keep unavailable modules isolated.
- Report permission or capability failures clearly.

Capability states must distinguish:

- Available.
- Unavailable.
- Unverified.

An unverified platform capability must not be treated as available.

## 13. Network and Transport Security

### Current Provider Configuration

The AI provider adapter requires HTTPS for remote provider URLs.

HTTP is permitted only for localhost.

Provider URLs containing embedded credentials, query strings, or fragments are rejected.

Provider requests use a configured timeout of 30 seconds.

### Android Platform Boundary

The standard Minecraft Bedrock Android client does not provide the same networking capabilities as a Bedrock Dedicated Server.

`@minecraft/server-net` must not be assumed to work on normal Android single-player worlds.

Cloud connectivity remains unverified until a supported transport is implemented and tested on the target device.

### Requirements

- Use HTTPS for public production API communication.
- Validate server responses.
- Reject malformed responses.
- Apply request timeouts.
- Avoid sending credentials through insecure channels.
- Do not interpret network failure as successful execution.
- Do not assume transport support without platform validation.

## 14. Request Tracking and Logging

### Request Tracking

The backend accepts an optional `x-request-id` header.

A supplied identifier is accepted only when it matches the configured 8 to 64 character pattern.

Otherwise, the backend generates a UUID.

The identifier is returned through:

`X-Request-ID`

The response envelope may also include `requestId`.

A request ID is diagnostic metadata, not an authentication token.

### Request Logging

The current HTTP request logger records:

- Request identifier.
- HTTP method.
- Request path.
- Response status code.
- Request duration.
- Timestamp.

The request logger does not intentionally record request bodies or authorization headers.

### Requirements

Logs must not contain:

- API keys.
- Passwords.
- Authorization headers.
- Private credentials.
- Unnecessary personal information.
- Complete sensitive request payloads.

Diagnostic output must not expose:

- Stack traces to public clients.
- Internal filesystem paths.
- Environment variables.
- Provider secrets.
- Private session contents.

## 15. Dependency and Supply Chain Security

Project dependencies must be managed carefully.

Requirements:

- Keep dependency versions controlled.
- Review dependency changes.
- Avoid unnecessary packages.
- Monitor known security advisories.
- Do not execute untrusted installation scripts.
- Review generated code before merging.
- Keep build and release workflows reproducible where practical.

The CI workflow currently includes a dependency security audit.

A successful dependency audit does not prove that every dependency or application behavior is secure.

Public releases must not include development credentials or local environment files.

## 16. Repository and Release Security

Before a public release:

- Check for committed secrets.
- Check for accidental private files.
- Review generated packages.
- Verify manifest and dependency metadata.
- Review permissions and capabilities.
- Confirm debug output does not expose sensitive information.
- Confirm release artifacts match the intended source revision.
- Review dependency audit results.

A successful CI build does not by itself prove that a release is secure.

## 17. Security Failure Behavior

When a security check fails:

1. Reject the affected operation.
2. Avoid continuing with unvalidated data.
3. Return a safe structured error.
4. Record safe diagnostic information.
5. Keep unrelated functionality operational when possible.
6. Do not silently bypass the failed security check.

Security failures must not be hidden by fabricated success responses.

## 18. Known Security Limitations

| Area | Current Understanding |
|---|---|
| Client identity | Client-controlled, not authentication |
| Session ownership | Validated using client ID |
| Session storage | In-memory |
| Context storage | In-memory |
| Usage quotas | In-memory |
| Rate limiting | Not sufficient against identity spoofing |
| CORS | Origin allowlist, not authentication |
| HTTP security headers | Basic headers implemented |
| Provider credentials | Backend environment configuration |
| Provider transport | HTTPS required for remote provider |
| Android cloud transport | Unverified |
| Floating overlay | Unverified |
| Action execution system | Future integration work |
| Persistent authentication | Not implemented |
| Production security audit | Not completed |

These limitations must remain visible until resolved and verified.

## 19. Security Verification Checklist

Before production release:

- [ ] Verify provider secrets are absent from public addon files.
- [ ] Verify invalid requests are rejected.
- [ ] Verify session ownership checks.
- [ ] Verify context isolation.
- [ ] Verify payload size limits.
- [ ] Verify rate-limit behavior.
- [ ] Verify quota enforcement.
- [ ] Verify CORS behavior.
- [ ] Verify HTTP security headers.
- [ ] Verify error responses do not leak secrets.
- [ ] Verify action schema validation.
- [ ] Verify permission checks.
- [ ] Verify unsupported capabilities fail safely.
- [ ] Verify HTTPS transport.
- [ ] Review dependencies.
- [ ] Scan release artifacts for accidental secrets.
- [ ] Perform an end-to-end security review.

---

**Document Owner:** LUMI Project  
**Roadmap Reference:** 15A.7D  
**Previous Document:** 15A.7C Error Contract Correction  
**Next Task:** 15A.7E Integration Documentation Correction
