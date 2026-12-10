
# LUMI Backend Security Audit Checklist

Version: 0.1.0
Stage: 14C.6.18B
Status: Review checklist

## 1. Audit Scope

This checklist reviews the current backend foundation. It does not certify the service as production-ready.

Status:
- [x] Implemented control observed in source.
- [ ] Not implemented or not verified.
- [!] Known limitation or follow-up required.

## 2. Identity and Authorization

- [x] Client ID format validation exists.
- [x] Session retrieval checks client ownership.
- [x] Session deletion checks client ownership.
- [x] Context routes include session ownership checks.
- [!] `x-lumi-client-id` is caller-controlled, not authentication.
- [!] Session ownership does not yet establish a trustworthy device identity.
- [ ] Implement server-verifiable identity before unrestricted public deployment.
- [ ] Add cross-account authorization tests after authentication exists.

## 3. Rate Limiting and Quota

- [x] Per-client request window is implemented.
- [x] Rate-limit entries have expiry cleanup.
- [x] Rate-limit map has a maximum capacity.
- [x] Per-client and global daily quotas are implemented.
- [!] Rate limiting uses caller-controlled client IDs.
- [!] In-memory counters reset after restart.
- [!] Multiple backend instances do not share counters.
- [!] Rate-limit map eviction can discard a client's current window.
- [!] Client ID validation is inconsistent: server.ts accepts 8-64 characters, while rate-limit and quota middleware accept up to 128 characters.
- [ ] Standardize client ID validation.
- [ ] Add persistent shared quota storage before multi-instance deployment.
- [ ] Add edge/network abuse protection before unrestricted public deployment.
- [ ] Keep the global daily AI cap enabled during beta.

## 4. Request and Payload Validation

- [x] JSON body limit is 16 KB.
- [x] Strict JSON parsing is enabled.
- [x] Client ID format validation exists.
- [x] Session ID UUID v4 validation exists.
- [x] Chat message limit is 2,000 characters.
- [x] World context has an 8 KB serialized-size limit.
- [x] World context uses defined fields.
- [ ] Verify every route rejects unexpected fields.
- [ ] Verify nested numeric values have appropriate ranges.
- [ ] Verify arrays have explicit item-count limits.
- [ ] Verify all errors use the standard response envelope.

## 5. HTTP and Browser Boundary

- [x] Express identification header is disabled.
- [x] Basic security headers are applied.
- [x] CORS uses an explicit origin allowlist.
- [x] Wildcard origins are not enabled.
- [x] Credential sharing is not enabled through CORS.
- [!] Requests without Origin are accepted for native-client compatibility. This is not authentication.
- [x] Unsupported HTTP methods are rejected.
- [x] JSON parsing and content-type validation are configured.
- [ ] Verify reverse-proxy trust settings before relying on forwarded IP addresses.
- [ ] Verify production HTTPS is enforced by the hosting layer.

## 6. Sessions and World Context

- [x] Session IDs use random UUID generation.
- [x] Sessions have a time-to-live.
- [x] Session count has an upper bound.
- [x] Message history has an upper bound.
- [x] Returned and stored session data is cloned.
- [x] Session deletion also removes associated context.
- [!] Sessions and context are in-memory.
- [!] Session ownership relies on an untrusted client ID.
- [ ] Verify context reads, writes, and deletes enforce ownership.
- [ ] Verify concurrent chat and deletion behavior.
- [ ] Define persistent storage expiry and deletion behavior before migration.

## 7. Secrets, Logs, and Provider Boundary

- [x] Provider credentials are configured on the backend.
- [x] Request IDs support request tracing.
- [x] Request logging records request metadata.
- [ ] Verify logs never contain authorization headers, provider keys, pairing codes, or sensitive world context.
- [ ] Verify provider errors do not expose credentials or internal stack traces.
- [ ] Keep model/provider selection under backend configuration.
- [ ] Review deployment secrets before public release.

## 8. Authentication Design Gate

- [x] Static shared secrets embedded in distributed addons are rejected.
- [x] Device/account pairing is the selected future direction.
- [!] Bedrock Android cloud transport has not been validated.
- [!] Secure credential persistence has not been validated.
- [ ] Do not implement persistent device tokens before transport and storage are verified.
- [ ] Future credentials must validate expiry, issuer, audience, subject, scope, and revocation.

## 9. Release Decision

**Not approved for unrestricted public deployment.**

The current backend is an initial foundation for controlled development and integration testing.

Blocking items before unrestricted public access:

1. Server-verifiable authentication and authorization.
2. Persistent shared quota and rate-limit strategy.
3. Verified Bedrock Android transport and credential storage.
4. Production HTTPS and hosting configuration review.
5. Completed route validation and authorization tests.

## 10. Next Stage

Proceed to 14C.6.19 reliability audit.

Review:
- Startup and shutdown behavior.
- Provider failure handling.
- Session concurrency.
- Memory limits.
- Process restart behavior.
