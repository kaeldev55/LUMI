
# LUMI Interface Rendering Foundation

Version: 0.1.0

Status: Source implementation prepared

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
Platform-specific UI implementation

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
- Close the interface when the player cancels.
- Handle invalid selections and presentation errors.
- Limit automatic screen transitions.

## Platform boundary

The renderer does not import Minecraft-specific UI modules.

A platform adapter must implement DialogPresenter.

This allows tests to run without a Minecraft runtime and prevents
the interface logic from depending directly on a specific UI API.

## Current limitations

- No floating overlay.
- No draggable button.
- No live chat text input.
- No live world information rendering.
- No persistent UI settings.
- No direct Minecraft dialog adapter yet.
- No Android in-game validation.

## Minecraft UI compatibility

The official @minecraft/server-ui module provides dialog-based
forms such as ActionFormData and ModalFormData.

These forms are not equivalent to a floating overlay.

The exact module version and minimum supported Minecraft version
must be validated before adding the dependency to the manifest.

## Completion criteria

- Renderer is independent from Minecraft-specific UI imports.
- Screen definitions are generated from controller state.
- Navigation and cancellation are handled.
- Invalid selections are rejected.
- Rendering behavior has mock-based test coverage.
- Platform adapter remains a separate integration task.
- 
