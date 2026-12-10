
# LUMI Backend Security Audit

Version: 0.1.0
Audit Stage: 14C.6.18
Status: Initial Review

## 1. Request Identity

Current implementation:
- Uses x-lumi-client-id.
- Validates client ID format.
- Uses client ID for session ownership.
- Uses client ID for rate limiting and quota.

Finding:
Client ID is not an authentication credential.
Clients can provide arbitrary identifiers.

Risk:
Identity spoofing and unauthorized resource access
when a client identifier is known or guessed.

Required improvement:
Introduce a server-verifiable client authentication
mechanism before production deployment.

## 2. Rate Limiting

Current implementation:
- 10 requests per client per 60 seconds.
- In-memory tracking.
- Maximum 10,000 tracked clients.
- Expired entries are cleaned up.

Finding:
Rate limiting relies on a client-controlled identifier.

Risk:
Clients may bypass limits by changing identifiers.

Required improvement:
Use authenticated identity and consider an additional
network-level abuse protection layer.

## 3. Daily Quota

Current implementation:
- Default user quota: 20 requests per day.
- Default global quota: 500 requests per day.
- UTC daily reset.
- In-memory counters.

Finding:
Quota data is not persistent or shared between instances.

Risk:
Restarting the backend resets usage counters.

Required improvement:
Use persistent shared storage before public deployment.

## 4. CORS

Current implementation:
- Explicit origin allowlist.
- No wildcard origin.
- No credential allowance.
- Native requests without Origin are accepted.

Finding:
CORS is a browser security policy, not authentication.

Required improvement:
Keep CORS and implement independent authentication.

## 5. Session Ownership

Current implementation:
- Session records contain clientId.
- Session retrieval checks ownership.
- Session deletion checks ownership.
- Context routes verify session ownership.

Finding:
Ownership checks are present but depend on
the client-controlled identity.

Required improvement:
Bind ownership to authenticated identity.

## 6. Request Validation

Current implementation:
- JSON body limit: 16 KB.
- Strict JSON parsing.
- Client ID validation.
- Session ID validation.
- Chat message limit: 2,000 characters.
- World context allowlist.
- World context limit: 8 KB.

Status:
Initial validation controls are implemented.

## 7. Error Handling

Current implementation:
- Centralized error responses.
- Invalid JSON classification.
- Oversized body handling.
- Internal errors do not expose stack traces in responses.
- Request ID tracking.

Status:
Initial error handling controls are implemented.

## 8. Deployment Limitations

The following are not yet production guarantees:

- Persistent session storage.
- Distributed rate limiting.
- Persistent quota storage.
- Strong client authentication.
- Multi-instance coordination.
- Minecraft Bedrock Android cloud transport validation.

## 9. Audit Conclusion

LUMI Backend has an initial security foundation.

It is not yet production-ready for unrestricted public access.

Authentication, persistent quota storage, and distributed
abuse protection must be addressed before public deployment.
