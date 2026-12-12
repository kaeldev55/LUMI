# World Availability Integration Contract

Version: 0.1.0
Phase: 15C.10H
Status: Implemented

## Purpose

Verify the integration contract between:

1. Player data readers.
2. World data availability classification.
3. World interface rendering.

The World screen must display availability states that accurately
represent the data returned by the runtime readers.

## Integration Contract

### Identity

- A valid player name is available.
- Missing or invalid identity is unavailable.
- Missing identity must not invalidate unrelated player data.

### Position

- Valid finite X, Y, and Z coordinates are available.
- Missing or invalid coordinates are unavailable.

### Dimension

- A valid dimension identifier is available.
- Missing or invalid dimension information is unavailable.

### Vitals

- Health and hunger both available: available.
- Only one available: partial.
- Neither available: unavailable.

### Inventory

- Inventory source unavailable: unavailable.
- Inventory fully readable: available.
- Inventory partially readable or truncated: partial.

An unavailable inventory must not be displayed as an empty inventory.

### Overall Availability

The overall state must reflect the five category states:

- All categories available: available.
- At least one category available or partial, but not all available: partial.
- All categories unavailable: unavailable.

## Test Coverage

`world-availability-integration-contract.test.mjs` verifies:

1. Complete player data.
2. Partial vitals.
3. Unavailable inventory.
4. Partial inventory.
5. Missing identity with other data still available.
6. Invalid player input.

## Runtime Boundary

These tests use mocked player objects.

They verify the integration contract but do not prove that
all Minecraft Android runtime components are available.

Actual in-game behavior must still be tested in Minecraft.

## Related Modules

- `world-data-availability.ts`
- `interface-renderer.ts`
- `player-vitals-reader.ts`
- `player-inventory-reader.ts`
- `inventory-summary-formatter.ts`

## Commit

`test(interface): verify world availability integration contract`
