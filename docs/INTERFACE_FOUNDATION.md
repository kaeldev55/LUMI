
# LUMI Interface Foundation

Version: 0.1.0
Phase: 15C.1
Status: Foundation implementation

## Design Direction

LUMI uses a layered dark interface with:

- Deep teal surfaces
- Mint and aqua accents
- Midnight navy backgrounds
- Soft borders and subtle lighting
- Touch-friendly interaction targets
- Clear visual hierarchy

## Interface Screens

- Home
- Chat
- World
- Settings

## Core Components

### InterfaceStateManager

Owns:
- Panel open/closed state
- Active screen
- Composer text
- Floating button preferences
- Normalized button position
- State revision

### ChatStore

Owns:
- Session-only chat history
- User, assistant, and system messages
- Message timestamps
- Message validation
- Maximum 80 retained messages

## Floating Button Preferences

- Visibility
- Position lock
- Compact, standard, and large sizes
- Opacity
- Glow preference
- Normalized screen position

These preferences are currently state models.
They do not prove that an Android overlay is rendered or draggable.

## Platform Boundary

The current implementation does not claim:
- Native floating overlay support
- JSON UI compatibility
- Persistent UI across Minecraft sessions
- Actual touch rendering
- Cloud chat connectivity

The rendering layer must be validated separately on Minecraft Bedrock Android.

## Completion Criteria

- [x] Interface state model
- [x] Screen navigation model
- [x] Composer state and validation
- [x] Floating button preference model
- [x] Position lock and reset
- [x] Session chat store
- [x] Message history limit
- [x] Defensive state snapshots
- [ ] Runtime rendering adapter
- [ ] Android touch validation
- [ ] 
