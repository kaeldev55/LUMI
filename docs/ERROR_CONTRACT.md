
# LUMI Error Contract

> **Document:** 15A.7C  
> **Project:** LUMI | Minecraft AI Assistant  
> **Version:** 0.1.1  
> **Status:** Corrected Implementation Reference

---

## 1. Purpose

This document defines how errors are represented and handled across LUMI.

It covers:

- Backend HTTP errors.
- AI provider failures.
- Session and context errors.
- Request validation failures.
- Rate limits and daily quotas.
- Addon runtime error conventions.
- Recovery and retry behavior.
- Logging and diagnostic boundaries.

This document distinguishes currently implemented backend behavior from recommended addon behavior.

## 2. Error Principles

Every LUMI component should follow these principles:

1. Errors must have stable identifiers.
2. Error messages must be safe to display.
3. Internal secrets must never appear in public responses.
4. Failed operations must not return fabricated success data.
5. Recoverable errors should provide a clear recovery path.
6. Unknown errors must be handled safely.
7. Diagnostic information must not expose sensitive information.
8. Unverified capabilities must never be reported as available.

## 3. Backend Error Envelope

Backend errors use the following structure:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {},
    "requestId": "optional-request-id"
  }
}
```

Fields:

| Field | Requirement | Description |
|---|---|---|
| success | Required | Always `false` |
| error.code | Required | Stable error identifier |
| error.message | Required | Human-readable message |
| error.details | Optional | Additional safe diagnostic information |
| error.requestId | Optional | Request tracking identifier |

The backend includes `details` only when supplied by the route or middleware.

The backend includes `requestId` when request tracking information is available.

Clients must not assume optional fields are always present.

## 4. Error Categories

These categories are conceptual classifications for the LUMI architecture. They are not automatically included as fields in every backend response.

| Category | Description |
|---|---|
| VALIDATION | Invalid request or data |
| SESSION | Session lifecycle failure |
| CONTEXT | World context failure |
| PROVIDER | AI provider failure |
| NETWORK | Connection failure |
| TIMEOUT | Operation exceeded its time limit |
| RATE_LIMIT | Request rate exceeded |
| QUOTA | Usage quota exceeded |
| PLATFORM | Unsupported or unavailable platform capability |
| RUNTIME | Addon runtime failure |
| INTERNAL | Unexpected internal failure |

## 5. Backend Error Reference

The following codes are based on the current backend implementation.

### 5.1 Request and Validation Errors

| HTTP | Code | Meaning |
|---:|---|---|
| 400 | `INVALID_CLIENT_ID` | Missing or invalid client identifier |
| 400 | `INVALID_SESSION_ID` | Invalid session identifier |
| 400 | `INVALID_MESSAGE` | Empty or invalid chat message |
| 400 | `INVALID_WORLD_CONTEXT` | World context failed validation |
| 400 | `INVALID_JSON` | Request body contains malformed JSON |
| 404 | `NOT_FOUND` | Requested route does not exist |
| 405 | `METHOD_NOT_ALLOWED` | HTTP method is unsupported |
| 413 | `MESSAGE_TOO_LONG` | Chat message exceeds 2,000 characters |
| 413 | `WORLD_CONTEXT_TOO_LARGE` | World context exceeds 8 KB |
| 413 | `PAYLOAD_TOO_LARGE` | HTTP request body exceeds 16 KB |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Required JSON content type is missing or unsupported |

### 5.2 Session Errors

| HTTP | Code | Meaning |
|---:|---|---|
| 404 | `SESSION_NOT_FOUND` | Session is missing, expired, or not owned by the client |
| 503 | `SESSION_CAPACITY_REACHED` | No eligible session slot is available |
| 500 | `SESSION_CREATION_FAILED` | Unexpected session creation failure |

### 5.3 Context Errors

| HTTP | Code | Meaning |
|---:|---|---|
| 404 | `CONTEXT_NOT_FOUND` | No world context is available for the session |

A missing or expired context does not automatically mean the session itself is invalid.

### 5.4 Rate Limit and Quota Errors

| HTTP | Code | Meaning |
|---:|---|---|
| 429 | `RATE_LIMIT_EXCEEDED` | Request rate limit reached |
| 429 | `USER_LIMIT_REACHED` | Client daily quota reached |
| 429 | `GLOBAL_LIMIT_REACHED` | Global daily quota reached |
| 429 | `QUOTA_EXCEEDED` | Fallback quota error when no specific reason is provided |

Rate-limit responses include a `Retry-After` header.

Quota responses may include usage information in `details`.

### 5.5 AI Provider Errors

| HTTP | Code | Meaning |
|---:|---|---|
| 502 | `AI_PROVIDER_NETWORK_ERROR` | Could not connect to the AI provider |
| 502 | `AI_PROVIDER_HTTP_ERROR` | AI provider returned an unsuccessful HTTP status |
| 502 | `AI_PROVIDER_INVALID_RESPONSE` | Provider returned invalid JSON or an invalid response structure |
| 502 | `AI_REQUEST_FAILED` | Unexpected error during AI request processing |
| 503 | `AI_PROVIDER_NOT_CONFIGURED` | AI provider is not configured |
| 503 | `AI_PROVIDER_CONFIGURATION_ERROR` | AI provider configuration is invalid |
| 504 | `AI_PROVIDER_TIMEOUT` | AI provider request timed out |

The provider adapter distinguishes timeout, network, HTTP, and invalid-response failures.

The chat route maps provider timeouts to HTTP 504 and other provider adapter errors to HTTP 502.

### 5.6 Server Errors

| HTTP | Code | Meaning |
|---:|---|---|
| 500 | `CHAT_REQUEST_STATE_ERROR` | Required chat request state is unavailable |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected backend error |
| 503 | `SERVER_SHUTTING_DOWN` | Backend is shutting down |

The central error middleware handles malformed JSON, oversized request bodies, and unexpected Express errors.

## 6. Error Handling by Layer

### 6.1 HTTP Middleware

The backend performs several checks before route processing:

- HTTP method validation.
- JSON body parsing.
- Content type validation for write requests.
- Client ID format validation when the header is supplied.
- UUID v4 validation for the optional session ID header.

Malformed JSON is returned as `400 INVALID_JSON`.

Oversized JSON request bodies are returned as `413 PAYLOAD_TOO_LARGE`.

Unexpected errors reaching the central error handler are returned as `500 INTERNAL_SERVER_ERROR`.

### 6.2 Chat Route

The chat route validates:

- Client identifier.
- Session identifier.
- Message content.
- Message length.
- Session ownership.
- AI provider availability.

The route may return validation, session, quota, rate-limit, provider, and internal chat-processing errors.

### 6.3 Session Route

The session route handles:

- Session creation.
- Session lookup.
- Session deletion.
- Session ownership validation.
- Session capacity failures.

Deleting a session also deletes its associated world context.

### 6.4 Context Route

The context route handles:

- Session ownership.
- Context structure validation.
- Context size validation.
- Context retrieval.
- Context expiration.
- Context deletion.

Invalid context data must not be stored.

## 7. Addon Error Contract

Addon services should use structured errors rather than relying only on unstructured strings.

Recommended structure:

```ts
interface LumiAddonError {
  code: string;
  message: string;
  category:
    | "VALIDATION"
    | "SESSION"
    | "CONTEXT"
    | "PROVIDER"
    | "NETWORK"
    | "TIMEOUT"
    | "RATE_LIMIT"
    | "QUOTA"
    | "PLATFORM"
    | "RUNTIME"
    | "INTERNAL";

  recoverable: boolean;
  timestamp: number;
  moduleId?: string;
  details?: Record<string, unknown>;
  causeCode?: string;
}
```

### Validation Rules

- `code` must be a non-empty string.
- `message` must be a non-empty string.
- `category` must use a supported category.
- `recoverable` must be a boolean.
- `timestamp` must be a finite, non-negative number.
- `moduleId`, when present, must be a non-empty string.
- `causeCode`, when present, must preserve the original error identifier.

This is a cross-module specification. It does not imply that every existing addon service already returns this exact object.

## 8. Recovery Classification

### Recoverable Errors

Examples:

- Temporary network failure.
- Provider timeout.
- Rate limit reached.
- Expired world context.
- Temporarily unavailable platform capability.

Expected behavior:

1. Preserve application stability.
2. Report the failure.
3. Avoid repeating expensive operations automatically.
4. Allow a controlled retry when appropriate.
5. Refresh stale data before using it again.
6. Respect server retry guidance.

### Non-Recoverable Errors

Examples:

- Invalid configuration.
- Invalid data contract.
- Unsupported required capability.
- Malformed internal state.
- Invalid request data.

Expected behavior:

1. Stop the affected operation.
2. Report the error.
3. Avoid using invalid data.
4. Keep unrelated modules operational when possible.
5. Require corrected input or configuration before retrying.

## 9. Retry Policy

Retries must be limited and controlled.

| Failure | Recommended Behavior |
|---|---|
| Temporary network failure | Limited retry |
| Provider timeout | Limited retry |
| Rate limit | Respect `Retry-After` |
| Daily quota exceeded | Do not retry automatically |
| Invalid request | Do not retry |
| Invalid session | Create a new session if appropriate |
| Invalid context | Validate and submit corrected data |
| Unsupported capability | Do not retry |
| Provider configuration error | Require configuration correction |

A retry must not create an unlimited request loop.

The backend remains responsible for enforcing rate limits and quotas.

The current backend does not provide a universal automatic retry mechanism for clients.

## 10. Timeout and Network Behavior

Every external operation should have a defined timeout.

When an operation times out:

- Stop waiting for the result.
- Return a structured timeout error.
- Avoid treating partial results as complete.
- Release associated resources where possible.
- Preserve unrelated module functionality.

The current AI provider adapter uses a 30-second request timeout.

A network failure must never be interpreted as a successful cloud response.

The client should distinguish:

- Backend unreachable.
- Connection interrupted.
- Request timed out.
- Invalid HTTP response.
- Invalid JSON response.
- Server-side error.

The addon must never fabricate an AI response to hide a failed request.

Offline local functionality may continue independently when supported.

## 11. Logging and Diagnostics

Logs should contain useful diagnostic metadata:

- Error code.
- Timestamp.
- Module identifier when available.
- Request identifier when available.
- Safe diagnostic details.

Logs must not contain:

- API keys.
- Provider authorization headers.
- Passwords.
- Session secrets.
- Unnecessary personal information.
- Complete sensitive request payloads.

User-facing messages should be concise and understandable.

Internal diagnostic messages may contain additional technical detail, provided they remain safe.

## 12. Error Propagation

Errors should preserve their original cause when propagated between modules.

A higher-level module may translate an error into a user-friendly message, but must not erase its original error code or misclassify its cause.

Example flow:

```text
AI Provider
    |
    v
Provider Adapter
    |
    v
Chat Route
    |
    v
HTTP Response
    |
    v
Addon Client
    |
    v
Error Handler
    |
    v
User Interface
```

Each layer is responsible for handling errors within its own boundary.

## 13. Platform Capability Errors

LUMI must distinguish between:

- Available capability.
- Unavailable capability.
- Unverified capability.

An unverified capability must not be treated as available.

Unsupported platform operations should return a clear platform error instead of attempting an unsafe fallback.

Cloud transport and floating overlay availability must remain unverified or unavailable until validated on the target Minecraft Android environment.

## 14. Security Requirements

1. Never return stack traces to public clients.
2. Never expose provider credentials.
3. Never expose environment variables.
4. Never trust client-provided error metadata.
5. Sanitize externally supplied error messages.
6. Avoid logging complete sensitive payloads.
7. Do not expose internal filesystem paths.
8. Keep diagnostic responses separate from user-facing messages.
9. Preserve request identifiers only as diagnostic metadata, not as authentication tokens.

## 15. Implementation Status

| Area | Status |
|---|---|
| Backend error envelope | Implemented |
| Central error middleware | Implemented |
| Request validation errors | Implemented |
| Session error handling | Implemented |
| Context error handling | Implemented |
| Provider error classification | Implemented |
| Rate-limit error handling | Implemented |
| Daily quota error handling | Implemented |
| Request tracking | Implemented |
| Structured addon error contract | Specification |
| Unified addon error propagation | Not completed |
| Addon recovery manager | Not completed |
| Android network failure handling | Not validated |
| End-to-end error verification | Not completed |

---

**Document Owner:** LUMI Project  
**Roadmap Reference:** 15A.7C  
**Previous Document:** 15A.7B API Contract Correction  
**Next Task:** 15A.7D Security Contract Correction
