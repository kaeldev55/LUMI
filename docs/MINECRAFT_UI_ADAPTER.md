
# Minecraft UI Adapter

Version: 0.1.1

Status: Adapter contract implemented.
Runtime API binding pending.

## Purpose

Connects the LUMI interface renderer to a Minecraft
ActionForm-compatible implementation.

## Architecture

InterfaceController
    -> InterfaceRenderer
        -> DialogPresenter
            -> MinecraftUIDialogAdapter
                -> MinecraftUIFactory
                    -> Minecraft ActionForm implementation

## Responsibilities

- Convert dialog definitions into action forms.
- Apply title and body text.
- Add buttons in their original order.
- Display forms to the requested player.
- Return cancellation state.
- Validate selection indices.
- Propagate form errors.

## Platform Boundary

The adapter currently uses an injected MinecraftUIFactory.

It does not directly import @minecraft/server-ui.

This separation allows the interface contract to be tested
without requiring the Minecraft runtime.

## Current Limitations

- Actual Minecraft API binding is not connected.
- Dependency and root lockfile have not been updated.
- No Android in-game test has been completed.
- This is not a floating overlay.
- Persistent chat input is not implemented.
- Cloud connectivity is not established.

## Next Integration Requirements

1. Confirm the supported @minecraft/server-ui version.
2. Update the behavior pack dependency.
3. Update the root package lockfile.
4. Implement the concrete ActionFormData factory.
5. Connect the renderer to a player interaction entry point.
6. Validate in Minecraft Android.

## Completion Criteria

- TypeScript compilation succeeds.
- Adapter tests pass.
- Renderer tests pass.
- Existing addon tests remain green.
- Actual Minecraft runtime behavior is tested separately.
