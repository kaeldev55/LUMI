# Inventory Summary Formatter

**Version:** 0.1.0  
**Phase:** 15C.9D  
**Module:** LUMI Interface

---

## 1. Overview

Inventory Summary Formatter converts raw player inventory data into a readable summary.

It groups item stacks with identical Minecraft type IDs.

## 2. Features

- Groups identical item types.
- Calculates total amount per item type.
- Counts item stacks.
- Tracks original slot positions.
- Sorts item types by total amount.
- Limits visible item types.
- Preserves partial and truncated states.
- Handles unavailable inventory data.

## 3. Main Functions

### summarizePlayerInventory(snapshot)

Creates a structured inventory summary.

### formatInventorySummary(snapshot, maxVisibleItems)

Creates formatted text lines for the LUMI interface.

## 4. Data Structure

Each summarized item contains:

- typeId
- totalAmount
- stackCount
- slots

## 5. Safety

- Validates display limits.
- Does not modify inventory contents.
- Does not execute inventory operations.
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

## 7. Commit

`feat(interface): add inventory summary formatter`
