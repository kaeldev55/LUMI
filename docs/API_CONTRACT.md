
# LUMI API Contract

**Document:** 15A.6A  
**Project:** LUMI | Minecraft AI Assistant  
**Version:** 0.1.0  
**Status:** Integration Specification  
**API Prefix:** `/v1`

---

## 1. Purpose

This document defines the current HTTP API contract between LUMI clients and the LUMI Backend.

It establishes:

- Available API endpoints.
- HTTP methods and request paths.
- Required headers.
- Request payload structures.
- Success response envelopes.
- Error response envelopes.
- Session and context ownership rules.

This document describes the existing backend implementation. It does not imply that Minecraft Android currently has a validated cloud transport.

## 2. API Conventions

### Base URL

The backend base URL depends on the deployment environment.

Example:

`https://your-lumi-backend.example.com`

The example domain is a placeholder, not an actual LUMI deployment address.

### API Prefix

All versioned endpoints use:

`/v1`

### Content Type

Requests containing JSON bodies must use:

`Content-Type: application/json`

### Character Encoding

JSON payloads use UTF-8 encoding.

## 3. Request Headers

| Header | Required | Description |
|---|---|---|
| `Content-Type` | For JSON requests | Must be `application/json`. |
| `x-lumi-client-id` | For session, chat, and context operations | Identifies the requesting client. |
| `x-lumi-session-id` | Optional | Session identifier header, when supplied, must be a valid UUID v4. |

### Client Identifier

The backend validates the client identifier using this format:

- Between 8 and 64 characters.
- Letters, numbers, underscores, and hyphens only.

Example:

`x-lumi-client-id: lumi_android_001`

A client identifier is not an authentication credential.

It must not be treated as proof of user identity or trusted authorization.

## 4. Response Format

### Success Envelope

Successful API responses use this structure:

```json
{
  "success": true,
  "data": {}
}
```

The `data` object contains endpoint-specific information.

### Error Envelope

Failed API responses use this structure:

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

The `requestId` field is included when request tracking information is available.

The `details` field may also be included for additional error information.

## 5. Endpoint Reference

### 5.1 Root Endpoint

**GET /**

Returns basic backend service information.

Example response:

```json
{
  "success": true,
  "data": {
    "service": "LUMI Backend",
    "status": "online",
    "version": "0.1.0"
  }
}
```

### 5.2 Health Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/v1/health` | Backend readiness |
| GET | `/v1/health/ready` | Readiness probe |
| GET | `/v1/health/live` | Liveness probe |

Readiness response:

```json
{
  "success": true,
  "data": {
    "service": "LUMI Backend",
    "status": "ready",
    "version": "0.1.0",
    "timestamp": "2026-12-11T00:00:00.000Z"
  }
}
```

Liveness response:

```json
{
  "success": true,
  "data": {
    "service": "LUMI Backend",
    "status": "alive",
    "timestamp": "2026-12-11T00:00:00.000Z"
  }
}
```

Readiness may return `503` when the backend is shutting down.

Liveness remains available during graceful shutdown.

### 5.3 Session Endpoints

#### Create Session

**POST /v1/sessions**

Required header:

`x-lumi-client-id`

Example request:

```http
POST /v1/sessions
Content-Type: application/json
x-lumi-client-id: lumi_android_001
```

No request body is required by the current implementation.

Example response:

```json
{
  "success": true,
  "data": {
    "sessionId": "00000000-0000-4000-8000-000000000000",
    "createdAt": 1796947200000,
    "expiresAt": 1796954400000
  }
}
```

Success status: `201 Created`.

#### Get Session

**GET /v1/sessions/{sessionId}**

Required header:

`x-lumi-client-id`

Example response:

```json
{
  "success": true,
  "data": {
    "sessionId": "00000000-0000-4000-8000-000000000000",
    "messageCount": 0,
    "createdAt": 1796947200000,
    "updatedAt": 1796947200000,
    "expiresAt": 1796954400000
  }
}
```

#### Delete Session

**DELETE /v1/sessions/{sessionId}**

Required header:

`x-lumi-client-id`

Example response:

```json
{
  "success": true,
  "data": {
    "sessionId": "00000000-0000-4000-8000-000000000000",
    "deleted": true,
    "message": "Session and associated context deleted successfully."
  }
}
```

Deleting a session also deletes its associated world context.

### 5.4 Chat Endpoint

**POST /v1/chat**

Processes a conversational request through the configured AI provider.

Required header:

`x-lumi-client-id`

Request body:

```json
{
  "sessionId": "00000000-0000-4000-8000-000000000000",
  "message": "What can I find in the Overworld?"
}
```

Request constraints:

| Field | Type | Requirement |
|---|---|---|
| `sessionId` | String | Required, 1–128 characters |
| `message` | String | Required, non-empty after trimming |
| `x-lumi-client-id` | Header | Required, valid client identifier |

Maximum message length: 2,000 characters.

Example success response:

```json
{
  "success": true,
  "data": {
    "sessionId": "00000000-0000-4000-8000-000000000000",
    "reply": "The Overworld contains many different biomes...",
    "model": "provider-model",
    "provider": "provider-name",
    "contextAvailable": false,
    "contextReceivedAt": null,
    "messageCount": 2
  }
}
```

The model and provider values depend on the configured AI provider.

### 5.5 World Context Endpoints

#### Submit World Context

**POST /v1/context**

Required header:

`x-lumi-client-id`

Request body:

```json
{
  "sessionId": "00000000-0000-4000-8000-000000000000",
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

Supported fields:

**Player**
- `position`: finite numeric coordinates `x`, `y`, and `z`.
- `dimension`: string, maximum 64 characters.
- `health`: finite number from 0 to 1000.
- `hunger`: finite number from 0 to 100.

**Environment**
- `biome`: string, maximum 100 characters.
- `weather`: string, maximum 100 characters.
- `time`: finite number from 0 to 24000.

**Nearby Entities**
- Maximum 20 entries.
- `typeId`: required string, maximum 128 characters.
- `name`: optional string.
- `distance`: optional finite numeric value.

**Active Navigation**
- `label`: required non-empty string, maximum 100 characters.
- `x`, `y`, and `z`: required finite numbers.

Unknown properties are rejected by the current validator.

Maximum serialized context size: 8 KB.

Example response:

```json
{
  "success": true,
  "data": {
    "receivedAt": 1796947200000,
    "expiresAt": 1796947260000
  }
}
```

#### Get World Context

**GET /v1/context/{sessionId}**

Required header:

`x-lumi-client-id`

Example response:

```json
{
  "success": true,
  "data": {
    "context": {
      "player": {
        "dimension": "minecraft:overworld"
      }
    },
    "receivedAt": 1796947200000,
    "expiresAt": 1796947260000
  }
}
```

#### Delete World Context

**DELETE /v1/context/{sessionId}**

Required header:

`x-lumi-client-id`

Example response:

```json
{
  "success": true,
  "data": {
    "deleted": true,
    "message": "World context deleted successfully."
  }
}
```

## 6. Error Reference

The following errors are defined by the current route implementations.

| HTTP Status | Error Code | Meaning |
|---|---|---|
| 400 | `INVALID_CLIENT_ID` | Client identifier is missing or invalid. |
| 400 | `INVALID_SESSION_ID` | Session identifier is invalid. |
| 400 | `INVALID_MESSAGE` | Chat message is empty or invalid. |
| 400 | `INVALID_WORLD_CONTEXT` | World context failed validation. |
| 404 | `SESSION_NOT_FOUND` | Session does not exist, expired, or is not owned by the client identifier. |
| 404 | `CONTEXT_NOT_FOUND` | No world context exists for the session. |
| 404 | `NOT_FOUND` | Requested route does not exist. |
| 405 | `METHOD_NOT_ALLOWED` | HTTP method is not supported. |
| 413 | `MESSAGE_TOO_LONG` | Chat message exceeds 2,000 characters. |
| 413 | `WORLD_CONTEXT_TOO_LARGE` | World context exceeds 8 KB. |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | JSON content type is required. |
| 502 | `AI_REQUEST_FAILED` | Unexpected AI processing failure. |
| 503 | `AI_PROVIDER_NOT_CONFIGURED` | AI provider is not configured. |
| 503 | `SESSION_CAPACITY_REACHED` | Session capacity is reached. |
| 503 | `SERVER_SHUTTING_DOWN` | Backend is shutting down. |
| 504 | `AI_PROVIDER_TIMEOUT` | AI provider request timed out. |

Additional errors may be returned by middleware, provider adapters, or startup validation.

Clients should not assume this table contains every possible infrastructure error.

## 7. Session Behavior

Current session configuration:

| Property | Value |
|---|---|
| Session lifetime | 2 hours |
| Maximum stored messages | 20 |
| Maximum active sessions | 1,000 |
| Storage | In-memory |
| Session identifier | UUID v4 |
| Ownership check | Client identifier comparison |

Session messages are stored in memory.

The backend removes older messages when the configured message limit is exceeded.

Session records do not survive a backend restart.

## 8. World Context Behavior

Current context configuration:

| Property | Value |
|---|---|
| Context lifetime | 60 seconds |
| Maximum serialized size | 8 KB |
| Maximum nearby entities | 20 |
| Storage | In-memory |
| Ownership validation | Associated session and client identifier |

World context is associated with a session and is available to chat processing when present.

Expired context is removed during context service operations.

## 9. Rate Limits and Quotas

The backend applies rate-limit and quota middleware to relevant endpoints.

Current configurable defaults include:

| Configuration | Default |
|---|---:|
| Daily client request limit | 20 |
| Global daily request limit | 500 |

These values may be changed through backend environment configuration.

Rate limiting and quota enforcement are not authentication.

Client-provided identifiers can be changed or spoofed. A future authenticated client architecture is required for stronger identity and abuse prevention.

## 10. Client Integration Rules

Any future LUMI client implementation should follow these rules:

1. Use the documented API paths and HTTP methods.
2. Send the required client identifier header.
3. Use JSON for request payloads.
4. Validate the success envelope before reading response data.
5. Handle error envelopes without assuming every failure has the same cause.
6. Respect session expiration.
7. Submit only supported world context fields.
8. Avoid sending unavailable or fabricated game information.
9. Handle network failures and timeouts.
10. Never embed AI provider credentials in distributed addon files.

## 11. Platform Integration Boundary

This API contract describes backend behavior only.

It does not establish a working network path from the standard Minecraft Android client.

The current platform decision remains:

- Mobile single-player is the primary addon target.
- Direct client networking through `@minecraft/server-net` is unavailable.
- Full cloud integration requires a separate validated transport.
- A Bedrock Dedicated Server bridge remains a possible future cloud integration profile.

No client should report cloud connectivity as successful until an actual supported transport has been tested.

## 12. Implementation Status

| Contract Area | Status |
|---|---|
| Health API | Implemented |
| Session API | Implemented |
| Chat API | Implemented |
| World Context API | Implemented |
| Success Envelope | Implemented |
| Error Envelope | Implemented |
| Client Authentication | Not implemented |
| Android Cloud Transport | Not validated |
| End-to-End Addon Integration | Not completed |

---

**Document Owner:** LUMI Project  
**Roadmap Reference:** 15A.6A  
**Next Specification:** 15A.6B Data Contract
