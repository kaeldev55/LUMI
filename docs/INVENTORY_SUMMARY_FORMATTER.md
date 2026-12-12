# Inventory Summary Formatter

**Version:** 0.5.0  
**Phase:** 15C.9J  
**Module:** LUMI Interface

---

## 1. Overview

Inventory Summary Formatter converts player inventory snapshots into structured and readable summaries.

The formatter is read-only and does not modify inventory contents.

## 2. Features

- Groups identical item types.
- Calculates total item amounts.
- Counts item stacks.
- Tracks inventory slot positions.
- Sorts item types by total amount.
- Limits visible item types.
- Preserves partial inventory status.
- Tracks failed inventory slots.
- Validates slot accounting.
- Detects duplicate slot identities.
- Validates scanned slot boundaries.
- Validates truncation metadata.
- Handles malformed entries.
- Prevents unsafe numeric aggregation.

## 3. Slot Accounting

The formatter validates:

`scannedSlots = occupiedSlots + emptySlots + failedSlots`

It also validates:

`scannedSlots <= totalSlots`

All counters must be safe non-negative integers.

## 4. Truncation Validation

The expected truncation state is:

`truncated = totalSlots > scannedSlots`

A mismatch marks the inventory summary as partial.

The formatter derives its returned truncation state from validated counters rather than blindly trusting the input flag.

## 5. Slot Identity

Every valid item entry must:

- Have a safe non-negative slot number.
- Reference a slot below `scannedSlots`.
- Use a unique slot identity.
- Have a valid item type ID.
- Have a positive safe integer amount.

The valid item entry count must match `occupiedSlots`.

Invalid entries are skipped and mark the summary as partial.

## 6. Main Functions

### summarizePlayerInventory(snapshot)

Creates a validated inventory summary.

### formatInventorySummary(snapshot, maxVisibleItems)

Creates formatted text lines for the interface.

Default visible item limit: 8.

Maximum visible item limit: 128.

## 7. Safety

- Read-only inventory processing.
- No gameplay modification.
- No arbitrary item execution.
- Safe numeric aggregation.
- Duplicate slot rejection.
- Invalid metadata detection.
- Truncation consistency validation.
- Partial data preservation.

## 8. Tests

Test file:

`addon/behavior_pack/tests/inventory-summary-formatter.test.mjs`

Coverage includes:

- Item grouping and sorting.
- Unavailable inventory.
- Partial inventory.
- Truncated inventory.
- Display limits.
- Unsafe amounts.
- Invalid item IDs.
- Invalid slot positions.
- Duplicate slot identities.
- Inconsistent counters.
- Truncation flag mismatch.
- Malformed entries.
- Failed slot tracking.
- Occupied slot consistency.

## 9. Scope

This module does not provide:

- Item movement.
- Item deletion.
- Item crafting.
- Inventory modification.
- Persistent inventory storage.

## 10. Commit

`fix(interface): validate inventory snapshot consistency`
