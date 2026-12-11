
# LUMI Security Contract

**Document:** 15A.6D  
**Project:** LUMI | Minecraft AI Assistant  
**Version:** 0.1.0  
**Status:** Security Specification

---

## 1. Purpose

This document defines the security requirements and trust boundaries for LUMI.

It covers:

- Backend and addon communication.
- Client input validation.
- AI provider credential protection.
- Session and context isolation.
- Rate limits and usage quotas.
- Module permissions.
- Logging and diagnostic safety.
- Platform limitations.
- Security testing requirements.

This document describes required security behavior. It does not claim that every requirement has already been implemented.

## 2. Security Principles

LUMI follows these principles:

1. Never trust client-provided data by default.
2. Validate all external input.
3. Keep provider credentials outside public addon packages.
4. Minimize sensitive data collection.
5. Separate AI-generated suggestions from executable actions.
6. Restrict operations to explicitly registered capabilities.
7. Fail safely when security checks cannot be completed.
8. Avoid exposing internal implementation details.
9. Keep security controls independent of AI instructions.
10. Document unverified security assumptions.

## 3. Trust Boundaries

LUMI contains several distinct trust boundaries.

```text
Minecraft Bedrock Addon
        |
        | Untrusted client input
        v
Backend API
        |
        | Validated application requests
        v
LUMI Backend Services
        |
        | Controlled provider requests
        v
AI Provider
```

Additional boundaries:

- Minecraft runtime to addon modules.
- Addon modules to the action registry.
- Backend services to session and context storage.
- Backend services to external providers.
- User-facing diagnostics to internal logs.

Data crossing a trust boundary must be validated before use.

## 4. Credential Protection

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

The current backend uses a client-provided identifier for certain request and usage controls.

This identifier is not cryptographic authentication.

Known limitations:

- A client can potentially change its identifier.
- A client can potentially impersonate another identifier.
- Client-side identity alone cannot establish trusted ownership.
- Current rate limiting and quotas must not be treated as strong abuse prevention.

Until a stronger authentication mechanism exists, the backend must treat client identity as untrusted metadata.

Do not describe the current client identifier as a secure login system.

## 6. Session Isolation

Session data must be isolated by the appropriate client ownership boundary.

Requirements:

1. Validate session identifiers.
2. Validate client ownership before accessing session data.
3. Reject invalid or unknown sessions.
4. Prevent accidental cross-session context exposure.
5. Apply session expiration rules.
6. Avoid returning internal session storage details.
7. Do not assume that an identifier supplied by the client proves ownership.

Session storage is currently in-memory.

Consequences:

- Session data may disappear after a backend restart.
- Session state is not automatically shared across backend instances.
- In-memory storage must not be treated as durable storage.

## 7. Context and World Data Protection

World context may contain information about a player's current Minecraft environment.

Requirements:

- Validate context payloads before processing.
- Enforce payload size limits.
- Reject malformed data.
- Apply context expiration rules.
- Avoid storing unnecessary world information.
- Do not expose context from unrelated sessions.
- Do not treat client-reported world data as independently verified.

The addon must only provide data through explicitly supported integration contracts.

LUMI must not claim access to arbitrary game data, private files, or unrelated addons.

## 8. Input Validation

Every external request must be validated.

Validation should cover:

- Required fields.
- Field types.
- String length.
- Numeric ranges.
- Allowed enum values.
- Payload size.
- Identifier format.
- Unexpected or malformed structures.

Invalid input must be rejected before it reaches sensitive operations.

AI-generated content must also be treated as untrusted input.

## 9. AI and Action Security

AI output must never receive unrestricted execution privileges.

The action system must follow this boundary:

```text
User Request
     |
     v
AI Suggests Action
     |
     v
Action Registry
     |
     v
Schema Validation
     |
     v
Permission Check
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
9. Never allow AI output to bypass addon capability checks.
10. Keep dangerous or unsupported operations unavailable by default.

AI suggestions and executable actions must remain separate concepts.

## 10. Module Permissions

Each module must declare its required capabilities.

The module system must:

- Check capability availability.
- Reject unsupported operations.
- Avoid granting undeclared permissions.
- Keep unavailable modules isolated.
- Report permission or capability failures clearly.

An unverified platform capability must not be treated as available.

## 11. Rate Limits and Usage Quotas

The backend currently includes rate limiting and usage quotas.

Known limitations:

- Client-controlled identifiers can be changed.
- In-memory counters are not durable.
- Counters are not automatically shared across multiple backend instances.
- These controls do not replace authentication.

Requirements for future production hardening:

- Use trusted identity where available.
- Enforce limits on the server.
- Apply request and payload limits.
- Prevent unlimited automatic retries.
- Monitor unusual request patterns.
- Define safe quota reset behavior.

Public beta quotas should remain conservative until actual operating costs are understood.

## 12. Network and Transport Security

Requirements:

- Use HTTPS for public production API communication.
- Validate server responses.
- Reject malformed responses.
- Apply request timeouts.
- Avoid sending credentials through insecure channels.
- Do not interpret network failure as successful execution.
- Do not assume that a transport is supported without platform validation.

### Android Platform Boundary

The standard Minecraft Bedrock Android client does not provide the same networking capabilities as a Bedrock Dedicated Server.

`@minecraft/server-net` must not be assumed to work on normal Android single-player worlds.

Cloud connectivity remains unverified until a supported transport is implemented and tested on the target device.

## 13. Logging and Privacy

Logs must contain only information necessary for diagnostics.

Never log:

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

User-facing errors should remain understandable without exposing internal implementation details.

## 14. Dependency and Supply Chain Security

Project dependencies must be managed carefully.

Requirements:

- Keep dependency versions controlled.
- Review dependency changes.
- Avoid unnecessary packages.
- Monitor known security advisories.
- Do not execute untrusted installation scripts.
- Review generated code before merging.
- Keep build and release workflows reproducible where practical.

Public releases must not include development credentials or local environment files.

## 15. Repository and Release Security

Before a public release:

- Check for committed secrets.
- Check for accidental private files.
- Review generated packages.
- Verify manifest and dependency metadata.
- Review permissions and capabilities.
- Confirm that debug output does not expose sensitive information.
- Confirm that release artifacts match the intended source revision.

A successful CI build does not by itself prove that a release is secure.

## 16. Security Failure Behavior

When a security check fails:

1. Reject the affected operation.
2. Avoid continuing with unvalidated data.
3. Return a safe structured error.
4. Record safe diagnostic information.
5. Keep unrelated functionality operational when possible.
6. Do not silently bypass the failed security check.

## 17. Known Security Limitations

| Area | Current Understanding |
|---|---|
| Client identity | Client-controlled, not authentication |
| Session storage | In-memory |
| Usage quotas | In-memory |
| Rate limiting | Not sufficient against identity spoofing |
| Provider credentials | Backend-side configuration |
| Android cloud transport | Unverified |
| Floating overlay | Unverified |
| Action execution system | Specification and future integration work |
| Production security audit | Not completed |

These limitations must remain visible until they are resolved and verified.

## 18. Security Verification Checklist

Before production release:

- [ ] Verify provider secrets are absent from public addon files.
- [ ] Verify invalid requests are rejected.
- [ ] Verify session ownership checks.
- [ ] Verify context isolation.
- [ ] Verify payload size limits.
- [ ] Verify rate-limit behavior.
- [ ] Verify quota enforcement.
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
**Roadmap Reference:** 15A.6D  
**Previous Specification:** 15A.6C Error Contract  
**Next Specification:** 15A.6E Integration Documentation
