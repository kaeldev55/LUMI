# LUMI Minecraft UI Runtime Integration

Version: 0.1.0

Status: Runtime source integration implemented.
CI verification and Android in-game verification tracked separately.

## 1. Runtime Architecture

Minecraft Script Event
    -> MinecraftPlayerInteractionSource
        -> InterfaceRuntime
            -> InterfaceRenderer
                -> InterfaceController
                    -> ChatStore
                -> MinecraftUIDialogAdapter
                    -> ActionFormData
                    -> ModalFormData

## 2. Opening the Interface

The current entry point is:

/scriptevent lumi:open

The interaction source listens to:

system.afterEvents.scriptEventReceive

Only events with the expected identifier and a
player entity source are accepted.

The command requires cheats to be enabled.

## 3. Interface Screens

### Home

- Chat
- World
- Settings
- Close

### Chat

- Displays recent messages.
- Accepts text through ModalFormData.
- Stores submitted messages in ChatStore.
- Displays a temporary system message when AI
  connectivity is unavailable.

### World

World information is not yet connected to
a live runtime data source.

### Settings

Visual interface preferences are not yet
connected to Minecraft UI controls.

## 4. API Dependencies

Behavior Pack dependencies:

- @minecraft/server: 2.10.0
- @minecraft/server-ui: 2.0.0

The UI implementation uses:

- ActionFormData
- ModalFormData
- ModalFormData.textField()
- ModalFormData.submitButton()
- Form response values

## 5. Platform Limitations

This implementation uses dialog-based forms.

It does not provide:

- Floating overlay UI.
- Persistent chat panel.
- Draggable interface button.
- Background cloud connectivity.
- Automatic world-state introspection.

The script event entry point is a manual
interaction trigger.

## 6. AI Connectivity

Submitted messages are currently stored locally.

No AI provider request is made by the interface.

A separate, validated transport layer is required
before cloud AI can be connected to Android
single-player Minecraft.

## 7. Verification

Automated verification:

- TypeScript compilation.
- Chat flow tests.
- Modal adapter tests.
- Existing interface tests.
- Existing backend tests.

Manual verification remains pending:

1. Import the packaged Behavior Pack.
2. Enable it in a test world.
3. Enable cheats.
4. Run /scriptevent lumi:open.
5. Confirm the LUMI home dialog appears.
6. Open Chat.
7. Submit a test message.
8. Confirm the message appears in chat history.
9. Confirm the temporary AI-unavailable message appears.
10. Reopen the interface and check the stored session.

CI success does not establish Android runtime
compatibility. Manual testing is required.

## 8. Completion Criteria

- Runtime entry point is connected.
- Minecraft UI API is bound.
- Chat input reaches ChatStore.
- Modal and action forms handle cancellation.
- Invalid input is rejected safely.
- Android in-game behavior is verified separately.
