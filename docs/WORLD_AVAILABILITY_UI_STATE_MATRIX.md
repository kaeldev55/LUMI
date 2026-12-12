# World Availability UI State Matrix

Version: 0.2.0
Phase: 15C.10J
Status: Corrected

## Purpose

Verify that the World interface displays correct availability
states across combinations of player data availability.

## Data Categories

The matrix covers six boolean inputs:

- Player identity
- Player position
- Player dimension
- Player health
- Player hunger
- Player inventory

These inputs produce 64 possible combinations.

## Test Coverage

The test verifies:

- Identity status
- Position status
- Dimension status
- Vitals status
- Inventory status
- Overall data status

## Expected State Rules

### Vitals

- Both health and hunger available: Available
- Only one available: Partially available
- Neither available: Unavailable

### Overall Availability

- Every category available: Available
- At least one category available or partial: Partially available
- Every category unavailable: Unavailable

A partially available category must not be treated as fully
available when calculating the overall state.

## Failure Correction

The initial matrix incorrectly treated partially available
vitals as fully available.

The expected overall-state calculation now preserves the
three-state availability model.

## Runtime Boundary

The test uses mocked player data and the actual interface
renderer.

It verifies presentation and classification integration.
It does not prove that every data component is available
on every Minecraft Bedrock platform.

## Test File

`world-availability-ui-state-matrix.test.mjs`

## Commit

`fix(interface): correct world availability state matrix`
