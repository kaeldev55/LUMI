# World Data Availability Consistency

Version: 0.1.0
Phase: 15C.10E
Status: Implemented

## Purpose

Verify that World Data Availability produces consistent results
for every supported combination of player data availability.

This phase focuses on classification correctness and output
consistency without changing the runtime implementation.

## Tested Categories

- Identity
- Position
- Dimension
- Vitals
- Inventory
- Overall availability

## Consistency Rules

### Identity, Position, and Dimension

Each category must resolve to one of:

- available
- unavailable

### Vitals

- Both health and hunger available: available.
- Only one available: partial.
- Neither available: unavailable.

### Inventory

- Inventory unavailable: unavailable.
- Inventory available and complete: available.
- Inventory available but partial: partial.

An unavailable inventory must never become partial merely
because its partial flag is true.

### Overall Availability

- Every category available: available.
- At least one category available or partial: partial,
  unless every category is available.
- Every category unavailable: unavailable.

## Test Coverage

`world-data-availability-consistency.test.mjs` verifies:

1. All 128 combinations of availability inputs.
2. Unavailable inventory classification.
3. Complete inventory classification.
4. Partial vitals classification.
5. Fully unavailable world data.
6. Null input handling.
7. Input immutability.
8. Independent output objects.

## Runtime Boundary

These tests validate the availability classifier.

They do not prove that every Minecraft runtime component
is available on Android.

Live runtime behavior must be verified separately in Minecraft.

## Commit

`test(interface): verify world availability consistency`
