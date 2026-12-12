# World Data Availability Regression Tests

Version: 0.1.0
Phase: 15C.10G
Status: Implemented

## Purpose

Protect the World Data Availability classifier against regressions.

This phase verifies that established classification behavior
remains consistent when other interface modules are changed.

## Regression Coverage

The test suite verifies:

1. Complete world data.
2. Missing player identity.
3. Missing player position.
4. Missing dimension.
5. Complete vitals.
6. Health-only availability.
7. Hunger-only availability.
8. Unavailable vitals.
9. Complete inventory.
10. Partial inventory.
11. Unavailable inventory.
12. Fully unavailable world data.
13. Overall availability rules.
14. Output structure.
15. Output isolation.
16. Independence between repeated calculations.

## Protected Rules

- Availability requires explicit boolean true.
- Vitals depend on health and hunger availability.
- Partial inventory requires an available inventory source.
- Missing categories cannot be reported as available.
- Overall availability must reflect all five categories.
- Invalid calculations must not contaminate later calculations.
- Returned objects must remain independent.

## Test File

`world-data-availability-regression.test.mjs`

## Runtime Boundary

These tests protect classification logic.

They do not prove that all Minecraft Android runtime APIs
are available or readable.

## Commit

`test(interface): add world availability regression coverage`
