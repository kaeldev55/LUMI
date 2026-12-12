# Inventory Summary Formatter

**Version:** 0.4.0  
**Phase:** 15C.9I  
**Module:** LUMI Interface

---

## 1. Overview

Inventory Summary Formatter converts player inventory snapshots into structured and readable summaries.

The formatter is read-only. It does not modify inventory contents or perform gameplay actions.

## 2. Features

- Groups identical Minecraft item types.
- Calculates total amount per item type.
- Counts item stacks.
- Tracks original inventory slot positions.
- Sorts item types by total amount.
- Limits visible item types.
- Preserves partial and truncated states.
- Tracks failed inventory slots.
- Validates inventory slot accounting.
- Detects duplicate slot identities.
- Rejects entries outside the scanned slot range.
- Validates occupied slot and item entry consistency.
- Handles unavailable inventory data.
- Rejects unsafe numeric values.
- Handles malformed item entries.

## 3. Inventory Summary Data

The summary exposes:

- `totalSlots`
- `scannedSlots`
- `occupiedSlots`
- `emptySlots`
- `failedSlots`
- `uniqueItemTypes`
- `totalItems`
- `items`

Each summarized item contains:

- `typeId`
- `totalAmount`
- `stackCount`
- `slots`

## 4. Slot Accounting

The formatter validates:

`scannedSlots = occupiedSlots + emptySlots + failedSlots`

It also validates:

`scannedSlots <= totalSlots`

Failed slots represent slots that could not be read or validated. They must not be counted as empty slots.

## 5. Slot Identity Validation

Every item entry must reference a unique slot.

The formatter checks that:

- Slot values are safe non-negative integers.
- Slot values are below `scannedSlots`.
- No two item entries use the same slot.
- Valid item entry count matches `occupiedSlots`.

Invalid or duplicate entries are skipped and mark the summary as partially available.

## 6. Main Functions

### summarizePlayerInventory(snapshot)

Creates a structured inventory summary.

### formatInventorySummary(snapshot, maxVisibleItems)

Creates formatted text lines for the LUMI interface.

Default visible item limit: 8.

Maximum visible item limit: 128.

## 7. Data Validation

The formatter validates:

- Item type ID.
- Item amount.
- Inventory slot.
- Inventory metadata.
- Slot accounting counters.
- Slot identity uniqueness.
- Occupied item entry count.
- Display limit.

Numeric values must be safe integers.

Item type IDs must not exceed 128 characters.

## 8. Safety

- Does not modify inventory contents.
- Does not execute inventory operations.
- Does not expose arbitrary item objects.
- Prevents unsafe numeric aggregation.
- Rejects invalid slot identities.
- Rejects duplicate slot entries.
- Handles malformed entries without terminating the formatter.
- Preserves unavailable inventory status.
- Distinguishes failed slots from empty slots.

## 9. Tests

Test file:

`addon/behavior_pack/tests/inventory-summary-formatter.test.mjs`

Coverage:

- Stack grouping.
- Item sorting.
- Unavailable inventory.
- Partial inventory.
- Truncated inventory.
- Display limits.
- Empty inventory.
- Unsafe numeric values.
- Invalid item IDs.
- Invalid inventory slots.
- Malformed item entries.
- Invalid snapshot metadata.
- Failed slot tracking.
- Inconsistent slot accounting.
- Scanned slot boundary validation.
- Duplicate slot identity rejection.
- Occupied slot and item entry consistency.

## 10. Scope

This module is a read-only presentation utility.

It does not provide:

- Item movement.
- Item deletion.
- Item crafting.
- Inventory modification.
- Persistent inventory storage.

## 11. Commit

`fix(interface): validate inventory slot identities`
