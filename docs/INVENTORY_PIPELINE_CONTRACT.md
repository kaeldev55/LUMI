# Inventory Pipeline Contract

**Version:** 0.1.0  
**Phase:** 15C.9K  
**Module:** LUMI Interface

---

## 1. Overview

Inventory Pipeline Contract verifies data consistency between:

1. Player Inventory Reader
2. Inventory Summary Formatter
3. Interface presentation output

The pipeline must preserve inventory availability, slot accounting, partial states, and truncation information.

## 2. Data Flow

Player
  |
  v
Player Inventory Reader
  |
  v
PlayerInventorySnapshot
  |
  v
Inventory Summary Formatter
  |
  v
InventorySummary
  |
  v
Interface Output

## 3. Contract Requirements

The reader must provide:

- Availability state.
- Total inventory slots.
- Scanned slots.
- Occupied slots.
- Empty slots.
- Failed slots.
- Truncation state.
- Valid item entries.

The formatter must preserve valid source information and identify inconsistent data.

## 4. Slot Accounting

The pipeline validates:

`scannedSlots = occupiedSlots + emptySlots + failedSlots`

The scanned slot count must not exceed total inventory slots.

## 5. Partial Inventory

Inventory data must be marked partial when:

- A slot cannot be read.
- An item entry is invalid.
- Inventory scanning is truncated.
- Slot accounting is inconsistent.
- Formatter validation rejects an entry.

## 6. Truncation

Truncation is expected when:

`totalSlots > scannedSlots`

The formatter must not report a complete inventory when the source snapshot is truncated.

## 7. Test File

`addon/behavior_pack/tests/inventory-pipeline-contract.test.mjs`

Coverage:

- Complete inventory pipeline.
- Empty inventory.
- Failed slot preservation.
- Truncated inventory.
- Unavailable inventory.
- Slot accounting consistency.
- Partial status presentation.

## 8. Scope

This phase validates data contracts only.

It does not add:

- Inventory modification.
- Item movement.
- Item deletion.
- Persistent inventory storage.
- Cloud inventory synchronization.

## 9. Commit

`test(interface): verify inventory pipeline contract`
