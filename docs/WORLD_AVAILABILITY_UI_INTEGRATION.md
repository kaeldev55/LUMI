# World Availability UI Integration

Version: 0.1.0  
Phase: 15C.10D  
Status: Implemented

## Purpose

Integrate the World Data Availability classification into the LUMI World screen.

The interface must distinguish between:

- Available
- Partially available
- Unavailable

The interface must not present missing data as valid empty data.

## Integrated Categories

| Category | Source |
|---|---|
| Identity | Runtime player name |
| Position | Runtime player coordinates |
| Dimension | Runtime player dimension |
| Vitals | Player Vitals Reader |
| Inventory | Player Inventory Reader |

## Overall Availability

The overall state is calculated by `createWorldDataAvailability`.

- Available: every category is available.
- Partially available: at least one category has available or partial data, but not all categories are fully available.
- Unavailable: every category is unavailable.

## UI Changes

The World screen now displays:

- Individual identity status
- Individual position status
- Individual dimension status
- Individual vitals status
- Individual inventory status
- Overall data status

Existing player values and inventory summary remain visible.

## Data Integrity

Unavailable inventory is not displayed as an empty inventory.

Unavailable health or hunger values remain explicitly marked as unavailable.

Partial inventory scans remain marked as partially available.

The UI does not infer unavailable values.

## Refresh Behavior

Data is read when the World screen is rendered.

This is an on-demand snapshot, not continuous background monitoring.

Opening the World screen again requests a new snapshot.

## Limitations

- No continuous world monitoring.
- No cloud AI integration.
- No companion application integration.
- Availability reflects the current reader results only.
- Runtime behavior still requires Minecraft testing.

## Tests

`interface-world-availability.test.mjs` covers:

1. Complete availability.
2. Missing identity.
3. Missing position.
4. Missing dimension.
5. Unavailable vitals.
6. Partially available vitals.
7. Unavailable inventory.
8. Partially scanned inventory.
9. Null player input.

## Commit

`feat(interface): integrate world data availability states`
