# World Availability UI State Matrix

Version: 0.1.0
Phase: 15C.10J
Status: Implemented

## Purpose

Verify that the World interface displays correct availability
states across combinations of player data availability.

## Data Categories

The matrix covers:

- Player identity
- Player position
- Player dimension
- Player health
- Player hunger
- Player inventory

## Test Coverage

The test evaluates all 64 combinations of the six boolean
availability inputs.

It verifies:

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
- At least one category available: Partially available
- No categories available: Unavailable

## Runtime Boundary

The test uses mocked player data and the actual interface
renderer.

It verifies presentation and classification integration.
It does not prove that every data component is available
on every Minecraft Bedrock platform.

## Test File

`world-availability-ui-state-matrix.test.mjs`

## Commit

`test(interface): verify world availability UI state matrix`
