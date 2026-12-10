
# LUMI Backend Authentication Design

Version: 0.1.0
Stage: 14C.6.18A
Status: Design approved for implementation planning

## 1. Goal

Replace trust in the client-controlled `x-lumi-client-id` header with a server-verifiable identity before unrestricted public deployment.

Authentication must not depend on a permanent secret embedded in a distributed Minecraft addon.

## 2. Current limitation

The current client ID is an identifier only. A caller can choose another value, so it cannot prove device ownership.

The Minecraft Bedrock Android client transport to the cloud backend has not yet been validated. Secure credential storage and supported outbound HTTP capability must also be confirmed on the actual target platform.

Therefore, implementing token endpoints before confirming the client transport would create an authentication system that may not be usable by the addon.

## 3. Rejected approach: embedded static API key

Do not ship a shared API key, provider key, signing secret, or permanent bearer token inside the Behavior Pack or Resource Pack.

Distributed addon files can be inspected and copied. A shared embedded secret would become public and could be used outside the intended client.

Provider API keys must remain exclusively on the backend.

## 4. Recommended future flow: account/device pairing

When a supported client transport and a suitable pairing UI exist, use this flow:

1. The addon requests a pairing challenge from the backend.
2. The backend returns a short-lived, single-use pairing code and expiry.
3. The user completes pairing through a trusted LUMI web/account surface.
4. The backend associates the approved device identity with the user's account.
5. The client receives a short-lived access credential.
6. The backend validates the credential on every protected request and derives the authenticated subject from the verified credential, not from a caller-supplied client ID.
7. The client renews credentials through a revocable device grant, subject to the security properties of the platform storage.

Pairing codes must be random, short-lived, single-use, rate-limited, and stored hashed where practical. Access credentials must have explicit expiry, issuer, audience, and subject validation. Device grants must be revocable.

This is a target design, not an implemented feature.

## 5. Credential storage gate

Do not enable persistent device credentials until the target Bedrock Android runtime demonstrates a suitable storage mechanism and its limitations are documented.

If credentials can be extracted from addon storage, treat them as revocable bearer credentials with limited scope and lifetime. Do not describe them as hardware-bound or tamper-proof.

If the platform cannot store credentials with acceptable risk, require re-pairing or use a trusted companion flow rather than embedding a permanent secret.

## 6. Authorization model

After authentication is implemented:

- Derive the account/device subject from verified credentials.
- Bind sessions and world context to that subject.
- Ignore or reject caller-supplied identity values for authorization.
- Keep session ownership checks on every read, write, and delete operation.
- Scope device credentials to the minimum required API capabilities.
- Never allow a client credential to select arbitrary provider models or access backend secrets.

## 7. Abuse controls

Authentication does not replace abuse protection.

- Apply request rate limits to the verified subject.
- Add network-level protection at the hosting edge where available.
- Keep a global daily AI request cap.
- Move per-subject and global quota counters to shared persistent storage before multi-instance deployment.
- Keep conservative beta quotas until operating costs and reliable revenue justify a reviewed change.
- Log request IDs and safe authentication failure categories, but never log bearer tokens, pairing codes, or provider secrets.

Current in-memory rate limits and quotas remain best-effort only. Restarting the process resets them, and multiple instances do not share counters.

## 8. Public beta decision

Until pairing, transport, and credential storage are implemented and tested:

- Treat `x-lumi-client-id` as a non-secure client label only.
- Do not claim that sessions are protected by strong client authentication.
- Keep AI usage quotas and global caps conservative.
- Do not expose the backend for unrestricted public use.
- Do not put provider credentials in the addon.
- Validate actual Bedrock Android connectivity before choosing the final token transport.

## 9. Implementation gates

Authentication implementation may begin only after these are verified:

1. A supported cloud transport from the target Bedrock Android environment.
2. A pairing surface that the user can access.
3. A documented credential persistence and revocation strategy.
4. Backend endpoints and tests for challenge creation, pairing, token validation, expiry, and revocation.
5. Authorization tests proving one account/device cannot access another account/device's sessions or context.

## 10. Conclusion

The selected direction is server-issued, short-lived, revocable device credentials obtained through account/device pairing.

No static shared secret will be embedded in the addon.

The design is intentionally not wired into the current API yet. The transport and platform-storage gates must be validated first; otherwise the backend could appear secure while the actual Minecraft client cannot safely use it.
