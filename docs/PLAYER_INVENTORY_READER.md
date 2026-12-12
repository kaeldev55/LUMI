# Player Inventory Reader

**Version:** 0.1.0  
**Phase:** 15C.9C  
**Module:** LUMI Interface

---

## 1. Overview

Player Inventory Reader allows LUMI to read the Minecraft player's inventory.

The reader accesses the `minecraft:inventory` component and retrieves item information from its container.

## 2. Data Collected

- Total inventory slots.
- Scanned inventory slots.
- Occupied slots.
- Empty slots.
- Item type ID.
- Item amount.
- Item slot index.

## 3. Technical Implementation

Main file:

`src/interface/player-inventory-reader.ts`

Main function:

`readPlayerInventory(player)`

Minecraft API:

- `minecraft:inventory`
- `EntityInventoryComponent.container`
- `Container.size`
- `Container.getItem(slot)`

## 4. Safety

The reader includes:

- Player validation.
- Component validation.
- Container validation.
- Item stack validation.
- Slot read error handling.
- Configurable scan limit.
- Partial inventory detection.
- Defensive unavailable response.

The reader does not modify inventory contents.

## 5. Interface Integration

The World screen displays:

- Inventory availability.
- Occupied slot count.
- Empty slot count.
- Item type IDs.
- Item amounts.
- Inventory scan status.

Only eight item stacks are displayed at once to keep the dialog readable.

## 6. Limitations

- Inventory data is read on-demand.
- It is not continuously synchronized.
- Item names currently use Minecraft type IDs.
- Custom display names and item lore are not included.
- Runtime compatibility still requires in-game testing.

## 7. Tests

Test files:

- `tests/player-inventory-reader.test.mjs`
- `tests/interface-world-inventory.test.mjs`

## 8. Commit

`feat(interface): add player inventory reader`

## Inventory Slot Accounting

The inventory reader tracks four slot counters:

- `scannedSlots`
- `occupiedSlots`
- `emptySlots`
- `failedSlots`

The accounting invariant is:

`scannedSlots = occupiedSlots + emptySlots + failedSlots`

A failed slot is never counted as an empty slot.

The reader marks the snapshot as partial when one or more slots fail validation or access.

Truncated scans are also marked as partial.

The reader does not modify inventory contents.
