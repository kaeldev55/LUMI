# World Data Availability

**Version:** 0.1.0  
**Phase:** 15C.10C  
**Module:** LUMI Interface

---

## 1. Objective

Provide a consistent availability classification for
player and world information displayed by the World screen.

## 2. Availability States

| State | Meaning |
|---|---|
| available | Data was successfully read |
| partial | Some data is available, but incomplete |
| unavailable | Data could not be read |

## 3. Data Categories

The availability contract tracks:

- Player identity
- Player position
- Dimension
- Player vitals
- Player inventory
- Overall world data

## 4. Vitals Rules

- Health and hunger available: available.
- Only one available: partial.
- Neither available: unavailable.

## 5. Inventory Rules

- Inventory available and complete: available.
- Inventory available but incomplete or truncated: partial.
- Inventory component unavailable: unavailable.

## 6. Overall Status Rules

- Every category available: available.
- At least one category available or partial,
  but not all categories available: partial.
- Every category unavailable: unavailable.

The overall status does not hide the individual
category states.

## 7. Implementation

Source:

`addon/behavior_pack/src/interface/world-data-availability.ts`

Tests:

`addon/behavior_pack/tests/world-data-availability.test.mjs`

The module is a pure classification layer.
It does not access Minecraft APIs or read player data.

## 8. Scope Exclusions

This phase does not implement:

- Continuous world monitoring.
- Automatic retries.
- Cloud synchronization.
- Persistent snapshots.
- UI rendering integration.

## 9. Commit

`feat(interface): add world data availability states`
