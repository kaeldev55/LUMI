# Inventory Summary UI Integration

**Version:** 0.1.0  
**Phase:** 15C.9E  
**Module:** LUMI Interface

---

## 1. Overview

This update integrates the Inventory Summary Formatter into the World Screen.

The interface no longer displays every inventory stack as a separate entry. Identical item types are grouped into a single summary entry.

## 2. Changes

- Integrated `formatInventorySummary()`.
- Displays occupied and empty inventory slots.
- Displays the number of unique item types.
- Displays the total amount of items.
- Groups identical item types.
- Displays total amount and stack count for each type.
- Limits visible item types to eight entries.
- Preserves unavailable inventory status.
- Preserves partial and truncated scan information.

## 3. Display Example

```text
INVENTORY
Occupied slots: 3/36
Empty slots: 33
Unique item types: 2
Total items: 25
Inventory status: Available

ITEM SUMMARY
minecraft:diamond x20 (2 stacks)
minecraft:bread x5 (1 stacks)
