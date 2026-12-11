
# LUMI Error Contract

**Document:** 15A.6C  
**Project:** LUMI | Minecraft AI Assistant  
**Version:** 0.1.0  
**Status:** Integration Specification

---

## 1. Purpose

This document defines how errors are represented, classified, and handled across LUMI.

The contract covers:

- Backend HTTP errors.
- AI provider errors.
- Session and context errors.
- Addon runtime errors.
- Validation errors.
- Timeout and network failures.
- Error reporting and recovery behavior.

The goal is to make failures predictable and prevent invalid data from being treated as successful operations.

## 2. Error Principles

Every LUMI component must follow these principles:

1. Errors must have a stable identifier.
2. Errors must be distinguishable by category.
3. Error messages must be safe to display.
4. Internal secrets must never appear in error responses.
5. Failed operations must not return fabricated success data.
6. Recoverable errors should provide a clear recovery path.
7. Unknown errors must be handled safely.
8. Diagnostic information must not expose sensitive information.

## 3. Standard Error Envelope

Backend HTTP errors use the following structure:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "requestId": "optional-request-id"
  }
}
```

Optional fields may include:

- `details`: safe additional validation information.
- `requestId`: request tracking identifier.

Clients must not depend on optional fields being present.

## 4. Error Categories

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

### 5.1 Request Errors

| Code | HTTP Status | Meaning |
|---|---:|---|
| INVALID_CLIENT_ID | 400 | Missing or invalid client identifier |
| INVALID_SESSION_ID | 400 | Invalid session identifier |
| INVALID_MESSAGE | 400 | Invalid chat message |
| INVALID_WORLD_CONTEXT | 400 | Invalid world context payload |
| NOT_FOUND | 404 | Route does not exist |
| METHOD_NOT_ALLOWED | 405 | HTTP method is unsupported |
| MESSAGE_TOO_LONG | 413 | Message exceeds configured limit |
| WORLD_CONTEXT_TOO_LARGE | 413 | Context exceeds configured limit |
| UNSUPPORTED_MEDIA_TYPE | 415 | Unsupported request content type |

### 5.2 Session Errors

| Code | HTTP Status | Meaning |
|---|---:|---|
| SESSION_NOT_FOUND | 404 | Session is missing, expired, or not owned by the client |
| SESSION_CAPACITY_REACHED | 503 | Session capacity has been reached |

### 5.3 Context Errors

| Code | HTTP Status | Meaning |
|---|---:|---|
| CONTEXT_NOT_FOUND | 404 | No context is available for the requested session |

### 5.4 Provider Errors

| Code | HTTP Status | Meaning |
|---|---:|---|
| AI_REQUEST_FAILED | 502 | AI provider request failed |
| AI_PROVIDER_NOT_CONFIGURED | 503 | Provider configuration is unavailable |
| AI_PROVIDER_TIMEOUT | 504 | Provider request timed out |

### 5.5 Server Errors

| Code | HTTP Status | Meaning |
|---|---:|---|
| SERVER_SHUTTING_DOWN | 503 | Backend is shutting down |

Other unexpected internal errors must use the existing standardized error middleware.

## 6. Addon Error Contract

Addon services must use structured errors rather than relying on unstructured strings.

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
    | "PLATFORM"
    | "RUNTIME"
    | "INTERNAL";

  recoverable: boolean;
  timestamp: number;
  moduleId?: string;
  details?: Record<string, unknown>;
}
```

### Validation Rules

- `code` must be a non-empty string.
- `message` must be a non-empty string.
- `category` must be one of the supported values.
- `recoverable` must be a boolean.
- `timestamp` must be a finite, non-negative number.
- `moduleId`, when present, must be a non-empty string.

The structure is a cross-module contract. It does not imply that every existing addon service already returns this exact object.

## 7. Recovery Classification

### Recoverable Errors

Examples:

- Temporary network failure.
- AI provider timeout.
- Expired world context.
- Temporarily unavailable platform capability.

Expected behavior:

1. Preserve application stability.
2. Report the failure.
3. Avoid repeating expensive operations automatically.
4. Allow a controlled retry when appropriate.
5. Refresh stale data before using it again.

### Non-Recoverable Errors

Examples:

- Invalid configuration.
- Invalid data contract.
- Unsupported required capability.
- Malformed internal state.

Expected behavior:

1. Stop the affected operation.
2. Report the error.
3. Avoid using invalid data.
4. Keep unrelated modules operational when possible.

## 8. Retry Policy

Retries must be limited and controlled.

Recommended policy:

| Failure | Retry Behavior |
|---|---|
| Temporary network failure | Limited retry |
| Provider timeout | Limited retry |
| Rate limit | Respect server retry guidance |
| Quota exceeded | Do not retry automatically |
| Invalid request | Do not retry |
| Invalid session | Create a new session if appropriate |
| Invalid context | Validate and submit corrected data |
| Unsupported capability | Do not retry |

A retry must not create an unlimited request loop.

The backend remains responsible for enforcing rate limits and quotas.

## 9. Timeout Behavior

Every external operation should have a defined timeout.

When an operation times out:

- Stop waiting for the result.
- Return a structured timeout error.
- Avoid treating partial results as complete.
- Release associated resources.
- Preserve unrelated module functionality.

Timeout values must come from the relevant runtime configuration.

## 10. Network Failure Handling

A network failure must not be interpreted as a successful cloud response.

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
- Error category.
- Timestamp.
- Module identifier.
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
Chat Service
    |
    v
HTTP Error Middleware
    |
    v
Addon Client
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

## 15. Implementation Status

| Area | Status |
|---|---|
| Backend error envelope | Implemented |
| Backend error middleware | Implemented |
| Error classification | Implemented |
| Request tracking | Implemented |
| Provider error handling | Implemented |
| Addon structured error contract | Specification |
| Unified addon error propagation | Not completed |
| Android network failure handling | Not validated |
| End-to-end error verification | Not completed |

---

**Document Owner:** LUMI Project  
**Roadmap Reference:** 15A.6C  
**Previous Specification:** 15A.6B Data Contract  
**Next Specification:** 15A.6D Security Contract
