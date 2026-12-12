# Interface Inventory Refresh

**Version:** 0.1.0  
**Phase:** 15C.9R  
**Module:** LUMI Interface

---

## 1. Objective

Verify that the World screen reads current inventory data
whenever the screen is opened.

## 2. Refresh Contract

- Inventory data is read during World screen rendering.
- A new opening must use a new inventory snapshot.
- Previous snapshots must not be reused as current data.
- Player identity and world information remain available.
- Inventory refresh must not require restarting the addon.

## 3. Test Coverage

Test file:

`addon/behavior_pack/tests/interface-inventory-refresh.test.mjs`

Coverage:

1. Inventory refresh after item amount changes.
2. Previous snapshot is not retained.
3. Player and world information remain intact.

## 4. Runtime Behavior

The current implementation performs on-demand reads.

It does not continuously poll inventory while the
World screen is closed.

## 5. Scope

This phase verifies interface refresh behavior.

It does not add inventory modification, background polling,
persistent storage, or cloud synchronization.

## 6. Commit

`test(interface): verify live inventory refresh`
