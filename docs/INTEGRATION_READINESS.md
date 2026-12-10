
# LUMI Integration Readiness

Version: 15A.1
Project: LUMI | Minecraft AI Assistant
Status: Architecture assessment

## 1. Target Platform

Primary target:
- Minecraft Bedrock Edition on Android.
- Standard Minecraft game client.
- Behavior Pack + Resource Pack.
- TypeScript Script API.

The initial development target is mobile single-player.

## 2. Confirmed Platform Constraint

The official `@minecraft/server-net` documentation states:

- HTTP networking is available only on Bedrock Dedicated Server.
- It does not function in the Minecraft game client.
- It does not function in Minecraft Realms.
- The module is pre-release and may change.

Therefore, the standard Android game client cannot use `@minecraft/server-net` as a direct cloud transport.

LUMI must not assume that ordinary Behavior Pack scripts can directly send HTTP requests to the cloud backend.

## 3. Supported Architecture Profiles

### Profile A: Mobile Single-player

Runs directly in the standard Minecraft Android client.

Available design direction:
- Local addon functionality.
- Player and world data exposed by supported Script API.
- Local HUD and settings.
- Local navigation and waypoint features where supported.
- Local action registry for approved in-game operations.

Cloud limitation:
- No direct HTTP connection from the standard client through `@minecraft/server-net`.
- Cloud AI requires a separate companion interface or another validated transport.
- Automatic cloud synchronization must remain disabled until a supported transport is proven.

### Profile B: Mobile + Bedrock Dedicated Server

Minecraft Android connects to a Bedrock Dedicated Server.

The server can act as a bridge between the addon and LUMI Backend.

Potential architecture:

Minecraft Android Client
        |
        v
Bedrock Dedicated Server
        |
        v
LUMI Server Bridge
        |
        v
LUMI Backend
        |
        v
AI Provider

Requirements:
- A running Bedrock Dedicated Server.
- Server-side addon deployment.
- Explicitly enabled server networking permissions.
- HTTPS backend communication.
- Server-side validation and authorization.
- Secure credential handling.

This profile is the intended route for full cloud integration.

## 4. Recommended Development Decision

Start with Profile A.

Reasons:
- The primary target is Android.
- Development can proceed without requiring a dedicated server.
- Local addon features can be built and tested independently.
- The architecture can later support Profile B without redesigning every module.

Do not implement fake cloud connectivity or placeholder success responses.

## 5. Addon Architecture

Proposed structure:

behavior_pack/
  manifest.json
  scripts/
    main.ts
    core/
    player/
    world/
    navigation/
    actions/
    settings/
    platform/

resource_pack/
  manifest.json
  ui/
  textures/
  texts/

The final structure may change after Script API and Resource Pack compatibility checks.

## 6. Backend Integration Contract

The existing backend provides:
- Health endpoints.
- Session endpoints.
- Chat endpoint.
- World context endpoints.
- Standard success and error response envelopes.

The addon integration must eventually support:
- Session creation.
- Chat requests.
- World context submission.
- Session cleanup.
- Network error handling.
- Request timeout handling.
- Connection status reporting.

No provider API key may be placed inside the addon.

## 7. UI Compatibility Gate

Before implementing the final floating interface:

1. Verify supported Script API UI capabilities.
2. Verify Resource Pack JSON UI compatibility on the target Android version.
3. Test touch interaction.
4. Test screen scaling and different resolutions.
5. Test coexistence with the normal Minecraft HUD.

A Script API form must not be represented as a floating overlay.

## 8. Security Requirements

- Never embed a shared permanent API secret in distributed packs.
- Treat client IDs as identifiers, not authentication.
- Keep provider credentials on the backend.
- Use server-issued credentials for future authenticated deployments.
- Validate all actions before execution.
- Never execute arbitrary code received from AI responses.
- Keep conservative AI quotas during beta.

## 9. Validation Checklist

- [ ] Confirm Minecraft target version.
- [ ] Confirm Script API module compatibility.
- [ ] Confirm player and world data availability.
- [ ] Confirm local addon behavior in Android.
- [ ] Confirm Resource Pack UI compatibility.
- [ ] Confirm touch interaction.
- [ ] Confirm the selected cloud transport.
- [ ] Confirm backend connectivity only through a supported transport.
- [ ] Confirm session and context ownership.
- [ ] Confirm failure handling when offline.

## 10. Current Decision

Initial development profile: Mobile Single-player.

Future full-cloud profile: Mobile + Bedrock Dedicated Server.

Architecture status: Ready for addon foundation planning.

Cloud integration status: Not yet implemented or validated.
