
# Inventory Summary Formatter

**Version:** 0.2.0  
**Phase:** 15C.9F  
**Module:** LUMI Interface

---

## 1. Overview

Inventory Summary Formatter converts player inventory snapshots into structured and readable summaries.

The formatter does not modify inventory contents or perform gameplay actions.

## 2. Features

- Groups identical Minecraft item types.
- Calculates total amount per item type.
- Counts item stacks.
- Tracks original inventory slot positions.
- Sorts item types by total amount.
- Limits visible item types.
- Preserves partial and truncated states.
- Handles unavailable inventory data.
- Rejects unsafe numeric values.
- Rejects malformed item entries.
- Limits item type ID length.
- Validates inventory slot boundaries.

## 3. Main Functions

### summarizePlayerInventory(snapshot)

Creates a structured inventory summary.

### formatInventorySummary(snapshot, maxVisibleItems)

Creates formatted text lines for the LUMI interface.

Default visible item limit: 8.

Maximum visible item limit: 128.

## 4. Data Validation

The formatter validates:

- Item type ID.
- Item amount.
- Inventory slot.
- Inventory metadata.
- Display limit.

Numeric values must be safe integers.

Item type IDs must not exceed 128 characters.

Invalid entries are skipped and mark the summary as partially available.

## 5. Safety

- Does not modify inventory contents.
- Does not execute inventory operations.
- Does not expose arbitrary item objects.
- Prevents unsafe numeric aggregation.
- Rejects item slots outside inventory bounds.
- Handles malformed entries without terminating the formatter.
- Preserves unavailable inventory status.

## 6. Tests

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

## 7. Scope

This module is a read-only presentation utility.

It does not provide:

- Item movement.
- Item deletion.
- Item crafting.
- Inventory modification.
- Persistent inventory storage.

## 8. Commit

`fix(interface): harden inventory summary validation`
