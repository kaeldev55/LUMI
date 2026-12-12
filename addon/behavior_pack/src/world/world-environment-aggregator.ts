import { readWorldClock } from "./world-clock-reader.js";
import { readWorldDimension } from "./world-dimension-reader.js";
import { readWorldBiome } from "./world-biome-reader.js";
import { readWorldWeather } from "./world-weather-reader.js";

import type { WorldClockSnapshot } from "./world-clock-reader.js";
import type { WorldDimensionSnapshot } from "./world-dimension-reader.js";
import type { WorldBiomeSnapshot } from "./world-biome-reader.js";
import type { WorldWeatherSnapshot } from "./world-weather-reader.js";

export interface WorldEnvironmentSources {
  clock: unknown;
  dimension: unknown;
  biome: unknown;
  weather: unknown;
}

export type WorldEnvironmentField<T> =
  | {
      status: "available";
      value: T;
    }
  | {
      status: "experimental";
      value: T;
      note: string;
    }
  | {
      status: "unavailable";
      reason: string;
    };

export interface WorldEnvironmentAggregateSnapshot {
  capturedAt: number;
  runtimeVerified: false;

  clock: WorldEnvironmentField<WorldClockSnapshot>;
  dimension: WorldEnvironmentField<WorldDimensionSnapshot>;
  biome: WorldEnvironmentField<WorldBiomeSnapshot>;
  weather: WorldEnvironmentField<WorldWeatherSnapshot>;
}

export type WorldEnvironmentAggregateResult =
  | {
      success: true;
      snapshot: WorldEnvironmentAggregateSnapshot;
    }
  | {
      success: false;
      error:
        | "invalid-source-container"
        | "invalid-capture-time";
    };

export function aggregateWorldEnvironment(
  sources: unknown,
  capturedAt: number = Date.now()
): WorldEnvironmentAggregateResult {
  if (
    typeof sources !== "object" ||
    sources === null ||
    Array.isArray(sources)
  ) {
    return {
      success: false,
      error: "invalid-source-container"
    };
  }

  if (
    !Number.isFinite(capturedAt) ||
    capturedAt < 0
  ) {
    return {
      success: false,
      error: "invalid-capture-time"
    };
  }

  const input = sources as Partial<WorldEnvironmentSources>;

  const clockResult = readWorldClock(input.clock);
  const dimensionResult = readWorldDimension(input.dimension);
  const biomeResult = readWorldBiome(input.biome);
  const weatherResult = readWorldWeather(input.weather);

  const clock: WorldEnvironmentField<WorldClockSnapshot> =
    clockResult.success
      ? {
          status: "available",
          value: clockResult.snapshot
        }
      : {
          status: "unavailable",
          reason: clockResult.error
        };

  const dimension: WorldEnvironmentField<WorldDimensionSnapshot> =
    dimensionResult.success
      ? {
          status: "available",
          value: dimensionResult.snapshot
        }
      : {
          status: "unavailable",
          reason: dimensionResult.error
        };

  const biome: WorldEnvironmentField<WorldBiomeSnapshot> =
    biomeResult.success
      ? {
          status: "available",
          value: biomeResult.snapshot
        }
      : {
          status: "unavailable",
          reason: biomeResult.error
        };

  const weather: WorldEnvironmentField<WorldWeatherSnapshot> =
    weatherResult.success
      ? {
          status: "experimental",
          value: weatherResult.snapshot,
          note: "Weather API support is experimental and not runtime-verified."
        }
      : {
          status: "unavailable",
          reason: weatherResult.error
        };

  return {
    success: true,
    snapshot: {
      capturedAt,
      runtimeVerified: false,
      clock,
      dimension,
      biome,
      weather
    }
  };
}
