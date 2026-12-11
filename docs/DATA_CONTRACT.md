
# LUMI Data Contract

**Document:** 15A.6B  
**Project:** LUMI | Minecraft AI Assistant  
**Version:** 0.1.0  
**Status:** Integration Specification  
**Related:** 15A.6A API Contract

---

## 1. Purpose

This document defines the data structures used by LUMI's addon and backend.

It establishes:

- Player data structures.
- World environment structures.
- Inventory and vitals structures.
- World context payloads.
- Data validation requirements.
- Snapshot timestamps.
- Data availability and integration boundaries.

The purpose is to maintain consistent data exchange between LUMI components without assuming that unavailable Minecraft data can be accessed.

## 2. General Data Rules

### 2.1 JSON Compatibility

Data exchanged between the addon and backend must be JSON-compatible.

Supported values:

- Strings
- Finite numbers
- Booleans
- Arrays
- Objects
- Explicit `null` values where allowed

Unsupported values:

- `undefined` as a serialized field
- `NaN`
- Positive or negative infinity
- Functions
- Class instances requiring custom serialization

### 2.2 Naming Convention

Data properties use camelCase.

Examples:

- `capturedAt`
- `dimensionId`
- `playerCount`
- `nearbyEntities`

Minecraft identifiers should preserve their namespace.

Example:

`minecraft:overworld`

### 2.3 Timestamp Convention

All snapshot timestamps use Unix epoch milliseconds.

Example:

```json
{
  "capturedAt": 1796947200000
}
```

Timestamps must be finite, non-negative numbers.

### 2.4 Snapshot Immutability

A returned snapshot represents data captured at a specific point in time.

Consumers must not assume that a snapshot automatically updates when the Minecraft world changes.

A new snapshot must be captured to obtain newer information.

---

## 3. Player Data Contract

### 3.1 Player Identity

Source:

`addon/behavior_pack/src/player/player-types.ts`

Interface:

```ts
interface PlayerIdentity {
  id: string;
  name: string;
}
```

Rules:

| Field | Type | Description |
|---|---|---|
| `id` | string | Player identifier |
| `name` | string | Player display name |

### 3.2 Player Directory Snapshot

```ts
interface PlayerDirectorySnapshot {
  capturedAt: number;
  playerCount: number;
  players: PlayerIdentity[];
}
```

Example:

```json
{
  "capturedAt": 1796947200000,
  "playerCount": 1,
  "players": [
    {
      "id": "player-id",
      "name": "Player"
    }
  ]
}
```

### 3.3 Player Position

```ts
interface PlayerPosition {
  x: number;
  y: number;
  z: number;
}
```

All coordinates must be finite numbers.

### 3.4 Player Snapshot

```ts
interface PlayerSnapshotEntry {
  id: string;
  name: string;
  position: PlayerPosition;
  dimensionId: string;
}

interface PlayerDataSnapshot {
  capturedAt: number;
  playerCount: number;
  players: PlayerSnapshotEntry[];
}
```

Example:

```json
{
  "capturedAt": 1796947200000,
  "playerCount": 1,
  "players": [
    {
      "id": "player-id",
      "name": "Player",
      "position": {
        "x": 120,
        "y": 64,
        "z": -35
      },
      "dimensionId": "minecraft:overworld"
    }
  ]
}
```

Position values represent the coordinates returned by the underlying Minecraft source.

The data layer must not silently round or replace coordinates.

---

## 4. Player Vitals Contract

Source:

`addon/behavior_pack/src/player/player-vitals.ts`

### 4.1 Vitals Entry

```ts
interface PlayerVitalsEntry {
  id: string;
  name: string;

  health: {
    current: number;
    maximum: number;
    percentage: number;
  };

  hunger: {
    current: number;
    maximum: number;
    percentage: number;
  };

  experience: {
    level: number;
    progress: number;
  };
}
```

### 4.2 Validation Rules

**Health**
- Current value must be finite.
- Maximum value must be greater than zero.
- Current value cannot exceed maximum.
- Current value cannot be negative.

**Hunger**
- Current and maximum values must be integers.
- Maximum value must be greater than zero.
- Current value must be between zero and maximum.

**Experience**
- Level must be a non-negative integer.
- Progress must be between 0 and 1.

### 4.3 Percentage Calculation

Health percentage:

`(current / maximum) * 100`

Hunger percentage:

`(current / maximum) * 100`

Percentages are derived values. They must not replace the original current and maximum values.

### 4.4 Snapshot

```ts
interface PlayerVitalsSnapshot {
  capturedAt: number;
  playerCount: number;
  players: PlayerVitalsEntry[];
}
```

Important:

The current vitals service uses an injected source. It is not yet connected to a verified live Minecraft runtime source.

---

## 5. Player Inventory Contract

Source:

`addon/behavior_pack/src/player/player-inventory.ts`

### 5.1 Inventory Item

```ts
interface PlayerInventoryItem {
  slot: number;
  typeId: string;
  amount: number;
  nameTag: string | null;
}
```

Validation:

| Field | Rule |
|---|---|
| `slot` | Integer from 0 to inventorySize - 1 |
| `typeId` | Non-empty string, maximum 128 characters |
| `amount` | Integer from 1 to 255 |
| `nameTag` | String or null, maximum 256 characters |

Duplicate slot identifiers are rejected.

### 5.2 Inventory Entry

```ts
interface PlayerInventoryEntry {
  id: string;
  name: string;
  inventorySize: number;
  itemCount: number;
  items: PlayerInventoryItem[];
}
```

Rules:

- Inventory size must be an integer between 1 and 256.
- Item count represents the number of supplied item entries.
- Empty slots are not required to be represented.
- Duplicate player identifiers are ignored by the current service.

### 5.3 Inventory Snapshot

```ts
interface PlayerInventorySnapshot {
  capturedAt: number;
  playerCount: number;
  players: PlayerInventoryEntry[];
}
```

Important:

The inventory service currently uses an injected source and is not connected to a verified live Minecraft runtime source.

---

## 6. World Environment Contract

Source:

`addon/behavior_pack/src/world/world-types.ts`

### 6.1 Weather State

```ts
interface WorldWeatherState {
  isRaining: boolean;
  isThundering: boolean;
}
```

Both properties are required booleans.

### 6.2 World Environment

```ts
interface WorldEnvironment {
  dimensionId: string;
  timeOfDay: number;
  day: number;
  biomeId: string | null;
  weather: WorldWeatherState;
}
```

Validation:

| Field | Rule |
|---|---|
| `dimensionId` | Non-empty string |
| `timeOfDay` | Finite number from 0 inclusive to 24000 exclusive |
| `day` | Non-negative integer |
| `biomeId` | Non-empty string or null |
| `weather` | Valid WorldWeatherState |

### 6.3 Environment Snapshot

```ts
interface WorldEnvironmentSnapshot {
  capturedAt: number;
  environment: WorldEnvironment;
}
```

Example:

```json
{
  "capturedAt": 1796947200000,
  "environment": {
    "dimensionId": "minecraft:overworld",
    "timeOfDay": 6000,
    "day": 12,
    "biomeId": "minecraft:plains",
    "weather": {
      "isRaining": false,
      "isThundering": false
    }
  }
}
```

A `null` biome means that biome information is unavailable.

It must not be interpreted as an actual unknown Minecraft biome identifier.

---

## 7. World Context Contract

Backend source:

`backend/src/services/context.service.ts`

World Context is the backend's current normalized context payload.

### 7.1 Player Context

```ts
interface PlayerContext {
  position?: {
    x: number;
    y: number;
    z: number;
  };

  dimension?: string;
  health?: number;
  hunger?: number;
}
```

### 7.2 Environment Context

```ts
interface EnvironmentContext {
  biome?: string;
  weather?: string;
  time?: number;
}
```

### 7.3 Entity Summary

```ts
interface EntitySummary {
  typeId: string;
  name?: string;
  distance?: number;
}
```

Maximum nearby entities: 20.

Distance must be a finite number between 0 and 10,000.

### 7.4 Navigation Target

```ts
interface NavigationTarget {
  label: string;
  x: number;
  y: number;
  z: number;
}
```

An active navigation target may also be `null` to represent no active target.

### 7.5 World Context

```ts
interface WorldContext {
  player?: PlayerContext;
  environment?: EnvironmentContext;
  nearbyEntities?: EntitySummary[];
  activeNavigation?: NavigationTarget | null;
}
```

All top-level sections are optional.

Unknown properties are rejected.

### 7.6 Stored World Context

```ts
interface StoredWorldContext {
  sessionId: string;
  context: WorldContext;
  receivedAt: number;
  expiresAt: number;
}
```

Current backend limits:

| Property | Value |
|---|---|
| Maximum serialized size | 8 KB |
| Context lifetime | 60 seconds |
| Nearby entity limit | 20 |
| Storage | In-memory |

---

## 8. Data Mapping

The following mapping describes the intended relationship between addon snapshots and backend context.

| Addon Data | Backend Context |
|---|---|
| Player position | `player.position` |
| Player dimension | `player.dimension` |
| Player health | `player.health` |
| Player hunger | `player.hunger` |
| World biome | `environment.biome` |
| World weather | `environment.weather` |
| World time | `environment.time` |
| Nearby entity type | `nearbyEntities[].typeId` |
| Nearby entity name | `nearbyEntities[].name` |
| Nearby entity distance | `nearbyEntities[].distance` |
| Navigation target | `activeNavigation` |

This mapping is a target integration contract.

It does not mean that all addon snapshots are currently connected to the backend.

---

## 9. Data Availability Classification

LUMI must distinguish between three data availability states.

### 9.1 Runtime Integrated

Data is obtained through an actual connected Minecraft runtime source.

Current examples:

- Player directory through `world.getAllPlayers()`.
- Player position and dimension snapshot through the connected player source.

### 9.2 Source Injected

A service can validate and transform supplied data, but its source is injected and has not been connected to a verified Minecraft runtime source.

Current examples:

- Player vitals.
- Player inventory.
- World environment service.

### 9.3 Not Implemented or Not Verified

Data cannot currently be presented as live information.

Examples include any future feature without a validated source or runtime integration.

Consumers must preserve this distinction when displaying information to the AI or user.

---

## 10. Error and Invalid Data Handling

A data provider must never silently convert invalid values into plausible game information.

Current player service errors include:

- `player-source-failed`
- `invalid-player-data`
- `invalid-player-vitals`
- `invalid-player-inventory`

World environment validation rejects invalid snapshots.

Backend World Context validation returns `INVALID_WORLD_CONTEXT` when the payload does not match the accepted structure.

Invalid snapshots must not be treated as successful data.

---

## 11. Data Integrity Rules

1. Never fabricate player or world information.
2. Never treat missing fields as zero unless the contract explicitly defines that behavior.
3. Preserve `null` when it has defined meaning.
4. Validate all numeric values.
5. Preserve Minecraft namespace identifiers.
6. Keep timestamps attached to snapshots.
7. Do not mix data from unrelated sessions.
8. Do not silently accept unknown fields.
9. Avoid mutating snapshots after they are returned.
10. Mark source availability accurately.

---

## 12. Implementation Status

| Data Contract | Status |
|---|---|
| Player Identity | Implemented |
| Player Directory Snapshot | Implemented |
| Player Position Snapshot | Implemented |
| Player Vitals Structure | Implemented |
| Player Inventory Structure | Implemented |
| World Environment Structure | Implemented |
| World Context Structure | Implemented |
| Backend Context Validation | Implemented |
| Player Vitals Runtime Integration | Not verified |
| Player Inventory Runtime Integration | Not verified |
| World Environment Runtime Integration | Not verified |
| Full Addon-to-Backend Data Pipeline | Not completed |

---

## 13. Compatibility Policy

Changes to existing data structures must be reviewed for compatibility.

Breaking changes include:

- Removing an existing field.
- Renaming an existing field.
- Changing a field's type.
- Changing validation limits.
- Changing the meaning of an existing value.

Breaking changes require coordinated updates to:

- Addon data providers.
- Backend validators.
- API documentation.
- Data contract documentation.
- Relevant automated tests.

Future contract versions should document migration requirements.

---

**Document Owner:** LUMI Project  
**Roadmap Reference:** 15A.6B  
**Previous Specification:** 15A.6A API Contract  
**Next Specification:** 15A.6C Error Contract
