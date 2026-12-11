
# LUMI Interface Rendering Foundation

Version: 0.2.0

Status: Implemented and Android UI launch verified

## Purpose

Separate interface presentation from interface state and chat logic.

The renderer consumes InterfaceController data and delegates dialog
presentation to an injected DialogPresenter.

## Architecture

InterfaceStateManager
        |
        v
InterfaceController
        |
        v
InterfaceRenderer
        |
        v
DialogPresenter
        |
        v
MinecraftUIDialogAdapter
        |
        v
Minecraft ActionFormData / ModalFormData

## Current screens

- Home
- Chat
- World
- Settings

## Renderer responsibilities

- Open the home screen when the interface is closed.
- Generate a dialog definition for the active screen.
- Process button selections.
- Navigate between screens.
- Handle cancellation.
- Handle invalid selections and presentation errors.
- Limit automatic screen transitions.
- Validate chat input.
- Process local chat commands.
- Display session chat history.
- Display available player information.
- Manage session interface preferences.

## Platform integration

The renderer does not import Minecraft-specific UI modules.

MinecraftUIDialogAdapter implements DialogPresenter using
the Minecraft server-ui forms.

ActionFormData is used for navigation menus.

ModalFormData is used for chat text input.

MinecraftPlayerInteractionSource listens for the
lumi:open script event from a player.

InterfaceRuntime manages interaction lifecycle and prevents
duplicate active interactions for the same player.

## Verified behavior

- [x] Renderer independent from Minecraft UI imports.
- [x] Home, Chat, World, and Settings screens.
- [x] Screen navigation.
- [x] Cancellation handling.
- [x] Invalid selection handling.
- [x] Mock-based renderer tests.
- [x] Action form adapter.
- [x] Modal form adapter.
- [x] Script event interaction source.
- [x] Runtime lifecycle tests.
- [x] Android Minecraft UI successfully opened using /scriptevent lumi:open.

## Current limitations

- No native floating overlay.
- No draggable floating button.
- No persistent UI settings.
- No cloud AI connection.
- Local chat uses predefined responses.
- World information is limited to data exposed by the current runtime integration.
- Full Android gameplay interaction testing remains necessary.

## Platform boundary

Minecraft dialog forms are not equivalent to a floating overlay.

The current implementation intentionally uses supported dialog forms
instead of claiming unsupported overlay behavior.

## Next integration work

- Connect more live player data.
- Expand world information.
- Connect local action execution.
- Design the cloud transport boundary separately.
