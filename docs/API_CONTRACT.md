
# LUMI API Contract

> **Document:** 15A.7B  
> **Project:** LUMI | Minecraft AI Assistant  
> **Version:** 0.1.1  
> **Status:** Corrected Implementation Reference  
> **API Prefix:** `/v1`

---

## 1. Purpose

This document describes the HTTP API currently implemented by the LUMI Backend.

It defines:

- Available endpoints and HTTP methods.
- Request headers and payloads.
- Success and error response envelopes.
- Session and world-context behavior.
- Rate limits and daily quotas.
- Current platform integration boundaries.

This document does not claim that Minecraft Android has a validated cloud transport.

## 2. API Conventions

### Base URL

The base URL depends on the backend deployment.

```text
https://your-lumi-backend.example.com
```

This is a placeholder, not an active LUMI deployment.

### API Prefix

All versioned endpoints use:

```text
/v1
```

### Content Type

JSON requests must use:

```http
Content-Type: application/json
```

The backend JSON parser has a maximum request body size of **16 KB**.

## 3. Request Headers

| Header | Requirement | Description |
|---|---|---|
| `Content-Type` | Required for JSON requests | Must be `application/json` |
| `x-lumi-client-id` | Required for session, chat, and context operations | Client identifier |
| `x-lumi-session-id` | Optional | If supplied, must be UUID v4 |

### Client Identifier

The global middleware validates a supplied client ID against:

- 8 to 64 characters.
- Letters, numbers, underscores, and hyphens.

Example:

```http
x-lumi-client-id: lumi_android_001
```

The route-level client ID checks also require a non-empty value with a maximum length of 128 characters. The global format validation is stricter when the header is present.

> **Security note:** A client ID is not authentication. It can be spoofed or changed by a client.

### Session Identifier

The optional `x-lumi-session-id` header is validated as UUID v4 when supplied.

The current chat endpoint uses `sessionId` in the JSON request body. Do not assume the optional header replaces that field.

## 4. Response Format

### Success

```json
{
  "success": true,
  "data": {}
}
```

### Error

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

`details` and `requestId` are optional. The backend includes `requestId` when request tracking information is available.

## 5. Endpoint Reference

### 5.1 Root

**GET /**

Returns basic service information.

### 5.2 Health

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/v1/health` | Readiness |
| GET | `/v1/health/ready` | Readiness probe |
| GET | `/v1/health/live` | Liveness probe |

Readiness returns service information and a timestamp. It returns `503 SERVER_SHUTTING_DOWN` when the backend is shutting down.

Liveness remains available during graceful shutdown.

### 5.3 Sessions

#### Create Session

**POST /v1/sessions**

Required header: `x-lumi-client-id`

No JSON request body is required.

Success status: `201 Created`.

#### Get Session

**GET /v1/sessions/{sessionId}**

Required header: `x-lumi-client-id`

#### Delete Session

**DELETE /v1/sessions/{sessionId}**

Required header: `x-lumi-client-id`

Deleting a session also deletes its associated world context.

### 5.4 Chat

**POST /v1/chat**

Required header: `x-lumi-client-id`

Request:

```json
{
  "sessionId": "generated-uuid",
  "message": "What can I find in the Overworld?"
}
```

Validation:

| Field | Requirement |
|---|---|
| `sessionId` | String, non-empty, maximum 128 characters |
| `message` | Non-empty string after trimming |
| Message length | Maximum 2,000 characters |
| Client ID | Required |

The session must exist and belong to the supplied client ID.

The backend includes stored world context when available.

### 5.5 World Context

#### Submit Context

**POST /v1/context**

Required header: `x-lumi-client-id`

Request:

```json
{
  "sessionId": "generated-uuid",
  "context": {
    "player": {
      "position": {
        "x": 120,
        "y": 64,
        "z": -35
      },
      "dimension": "minecraft:overworld",
      "health": 20,
      "hunger": 20
    },
    "environment": {
      "biome": "minecraft:plains",
      "weather": "clear",
      "time": 6000
    },
    "nearbyEntities": [
      {
        "typeId": "minecraft:cow",
        "name": "Cow",
        "distance": 5.5
      }
    ],
    "activeNavigation": {
      "label": "Home",
      "x": 100,
      "y": 64,
      "z": -20
    }
  }
}
```

All context sections are optional.

**Player**
- `position`: object containing finite numeric `x`, `y`, and `z`.
- `dimension`: optional string, maximum 64 characters.
- `health`: optional finite number from 0 to 1000.
- `hunger`: optional finite number from 0 to 100.

**Environment**
- `biome`: optional string, maximum 100 characters.
- `weather`: optional string, maximum 100 characters.
- `time`: optional finite number from 0 to 24000.

**Nearby Entities**
- Optional array, maximum 20 entries.
- `typeId`: required non-empty string, maximum 128 characters.
- `name`: optional string, maximum 100 characters.
- `distance`: optional finite number from 0 to 10000.

**Active Navigation**
- May be an object or `null`.
- Object requires a non-empty `label` of maximum 100 characters.
- `x`, `y`, and `z` must be finite numbers.

Unknown properties are rejected by the validator.

Maximum serialized world context size: **8 KB**.

#### Get Context

**GET /v1/context/{sessionId}**

Required header: `x-lumi-client-id`

The session must exist and belong to the supplied client ID.

If context is unavailable or expired, the backend returns `404 CONTEXT_NOT_FOUND`.

#### Delete Context

**DELETE /v1/context/{sessionId}**

Required header: `x-lumi-client-id`

The session must exist and belong to the supplied client ID.

## 6. Error Reference

| HTTP | Error Code | Meaning |
|---|---|---|
| 400 | `INVALID_CLIENT_ID` | Missing or invalid client identifier |
| 400 | `INVALID_SESSION_ID` | Invalid session identifier |
| 400 | `INVALID_MESSAGE` | Empty or invalid chat message |
| 400 | `INVALID_WORLD_CONTEXT` | Context failed validation |
| 400 | `INVALID_JSON` | Malformed JSON body |
| 404 | `SESSION_NOT_FOUND` | Session missing, expired, or not owned by client |
| 404 | `CONTEXT_NOT_FOUND` | No context available for session |
| 404 | `NOT_FOUND` | Route does not exist |
| 405 | `METHOD_NOT_ALLOWED` | HTTP method is unsupported |
| 413 | `MESSAGE_TOO_LONG` | Chat message exceeds 2,000 characters |
| 413 | `WORLD_CONTEXT_TOO_LARGE` | Context exceeds 8 KB |
| 413 | `PAYLOAD_TOO_LARGE` | HTTP request body exceeds 16 KB |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | JSON content type required |
| 429 | `RATE_LIMIT_EXCEEDED` | Rate limit reached |
| 429 | `USER_LIMIT_REACHED` | Daily client quota reached |
| 429 | `GLOBAL_LIMIT_REACHED` | Global daily quota reached |
| 500 | `CHAT_REQUEST_STATE_ERROR` | Chat request state unavailable |
| 500 | `SESSION_CREATION_FAILED` | Session creation failed |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected backend error |
| 502 | `AI_PROVIDER_NETWORK_ERROR` | Provider network connection failed |
| 502 | `AI_PROVIDER_HTTP_ERROR` | Provider returned unsuccessful HTTP status |
| 502 | `AI_PROVIDER_INVALID_RESPONSE` | Provider response invalid |
| 502 | `AI_REQUEST_FAILED` | Unexpected AI processing failure |
| 503 | `AI_PROVIDER_NOT_CONFIGURED` | Provider is not configured |
| 503 | `AI_PROVIDER_CONFIGURATION_ERROR` | Provider configuration is invalid |
| 503 | `SESSION_CAPACITY_REACHED` | No eligible session slot available |
| 503 | `SERVER_SHUTTING_DOWN` | Backend is shutting down |
| 504 | `AI_PROVIDER_TIMEOUT` | Provider request timed out |

The backend may also return `QUOTA_EXCEEDED` as a fallback quota code if the quota service does not provide a specific reason.

## 7. Session Behavior

| Property | Current Value |
|---|---|
| Session lifetime | 2 hours |
| Maximum stored messages | 20 |
| Maximum active sessions | 1,000 |
| Storage | In-memory |
| Session ID generation | UUID v4 |
| Ownership | Client ID comparison |

Important behavior:

- Session expiration is refreshed when messages are added.
- Older messages are removed when the message limit is exceeded.
- Expired sessions are cleaned up during service operations.
- At capacity, the service attempts to evict the oldest session that is not currently queued.
- If no eligible session exists, creation fails with `SESSION_CAPACITY_REACHED`.
- Session data does not survive a backend restart.

## 8. World Context Behavior

| Property | Current Value |
|---|---|
| Context lifetime | 60 seconds |
| Maximum serialized size | 8 KB |
| Maximum nearby entities | 20 |
| Storage | In-memory |
| Ownership | Validated through associated session |

Context is associated with a session ID.

The service clones stored and returned context data. Expired context is removed during context service operations.

Context does not survive a backend restart.

## 9. Rate Limits and Quotas

### Rate Limit

The current rate-limit middleware applies to:

- Chat
- Session endpoints
- Context endpoints

Defaults:

| Setting | Value |
|---|---:|
| Window | 60 seconds |
| Maximum requests | 10 per client ID |
| Maximum tracked client IDs | 10,000 |

When exceeded, the backend returns `429 RATE_LIMIT_EXCEEDED` and includes a `Retry-After` header.

### Daily Quota

Daily quota middleware is currently applied to **chat requests**.

Default values are configurable through backend environment settings:

| Setting | Default |
|---|---:|
| Client daily limit | 20 |
| Global daily limit | 500 |

The chat response middleware also exposes remaining quota through:

- `X-LUMI-Requests-Remaining`
- `X-LUMI-Global-Requests-Remaining`

Quota and rate-limit storage are in-memory. They are not durable across backend restarts.

Neither mechanism provides authentication. Changing a client ID can bypass client-specific tracking.

## 10. Client Integration Rules

Future clients should:

1. Use the documented HTTP methods and endpoint paths.
2. Supply a valid client identifier.
3. Send JSON request bodies where required.
4. Include `sessionId` in the chat and context request bodies.
5. Validate the success envelope before reading response data.
6. Handle error codes individually.
7. Respect session and context expiration.
8. Avoid submitting unavailable or fabricated world information.
9. Handle timeouts and network failures.
10. Never embed AI provider credentials in distributed addon files.

## 11. Platform Integration Boundary

This contract describes backend behavior. It does not prove a working network connection from Minecraft Android single-player.

Current project constraints:

- Android single-player remains the primary addon target.
- `@minecraft/server-net` is not available to the standard Android client.
- A separate validated transport is required for cloud AI.
- A Bedrock Dedicated Server bridge remains a possible future integration profile.
- No client should report cloud connectivity as working until the transport is actually tested.

## 12. Implementation Status

| Contract Area | Status |
|---|---|
| Root endpoint | Implemented |
| Health endpoints | Implemented |
| Session API | Implemented |
| Chat API | Implemented |
| World Context API | Implemented |
| Success and error envelopes | Implemented |
| Rate limiting | Implemented |
| Daily quota | Implemented |
| Client authentication | Not implemented |
| Persistent session storage | Not implemented |
| Android cloud transport | Not validated |
| End-to-end addon integration | Not completed |

---

**Document Owner:** LUMI Project  
**Roadmap Reference:** 15A.7B  
**Previous Document:** 15A.6A API Contract  
**Next Task:** 15A.7C Error Contract Correction
