# World Availability Runtime Snapshot

Version: 0.1.0
Phase: 15C.10I
Status: Implemented

## Purpose

Verify that World Data Availability reflects the current player
state every time the World screen is opened.

## Coverage

1. Availability changes between World openings.
2. Unavailable-to-available transitions.
3. Snapshot isolation between separate renders.
4. Position availability refresh.
5. Dimension availability refresh.
6. Player identity availability refresh.
7. Repeated component reads.

## Expected Behavior

Each World screen opening must:

- Read current player identity.
- Read current player position.
- Read current dimension.
- Read current vitals.
- Read current inventory.
- Recalculate category availability.
- Recalculate overall availability.

## Snapshot Isolation

A previously rendered snapshot must not change when the
underlying player data changes afterward.

A new World opening must produce a new snapshot.

## Runtime Boundary

Tests use mocked Minecraft player objects.

They verify snapshot behavior at the interface layer.
They do not establish that all runtime components are
available on every Minecraft Bedrock platform.

## Test File

`world-availability-runtime-snapshot.test.mjs`

## Commit

`test(interface): verify world availability runtime snapshots`
