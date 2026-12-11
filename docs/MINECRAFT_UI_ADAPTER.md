
# Minecraft UI Adapter

Version: 0.1.0
Status: Adapter contract implemented, runtime integration pending.

## Purpose

The Minecraft UI Adapter connects LUMI's abstract DialogPresenter
contract to a Minecraft ActionForm-compatible implementation.

It keeps Minecraft-specific form creation outside the interface
renderer and controller.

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
- Display the form to the requested player.
- Return cancellation state.
- Validate selection indices.
- Propagate form errors to the renderer.

## Platform Boundary

The adapter currently depends on an injected MinecraftUIFactory.

It does not directly import @minecraft/server-ui.

This is intentional. The actual Minecraft API dependency must be
validated against the supported Bedrock version range before
runtime integration.

## Limitations

- No actual Minecraft form is created by the mock factory.
- No Android in-game test has been completed.
- This is not a floating overlay.
- This does not provide a persistent chat input.
- This does not establish cloud connectivity.

## Tests

The adapter test suite covers:

- Presenter contract compatibility.
- Form definition mapping.
- Player forwarding.
- Valid selections.
- Canceled forms.
- Invalid selections.
- Invalid definitions.
- Empty button labels.
- Form error propagation.

## Completion Criteria

- TypeScript compilation succeeds.
- Adapter tests pass.
- Existing interface renderer tests remain green.
- Actual Minecraft UI integration remains a separate task.
- 
