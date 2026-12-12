import {
  aggregateWorldEnvironment
} from "./world-environment-aggregator.js";

import type {
  WorldEnvironmentAggregateResult
} from "./world-environment-aggregator.js";

export interface WorldRuntimePlayer {
  dimension: {
    id: string;
    getBiome?: (location: {
      x: number;
      y: number;
      z: number;
    }) => {
      id: string;
    };
    getWeather?: () => string;
  };

  location: {
    x: number;
    y: number;
    z: number;
  };
}

export interface WorldRuntimeClock {
  getTimeOfDay(): number;
  getDay(): number;
}

export type WorldRuntimePlayerProvider =
  () => WorldRuntimePlayer | undefined;

export function readWorldEnvironmentRuntime(
  worldSource: unknown,
  playerProvider: unknown,
  capturedAt: number = Date.now()
): WorldEnvironmentAggregateResult {
  let player: WorldRuntimePlayer | undefined;

  if (typeof playerProvider === "function") {
    try {
      player = (
        playerProvider as WorldRuntimePlayerProvider
      )();
    } catch {
      player = undefined;
    }
  }

  let dimensionSource: unknown = null;
  let biomeSource: unknown = null;
  let weatherSource: unknown = null;

  if (player) {
    try {
      const dimension = player.dimension;
      const location = player.location;

      dimensionSource = {
        dimension
      };

      biomeSource = {
        dimension,
        location
      };

      weatherSource = {
        getWeather: () => {
          if (typeof dimension.getWeather !== "function") {
            throw new Error("Weather API unavailable.");
          }

          return dimension.getWeather();
        }
      };
    } catch {
      dimensionSource = null;
      biomeSource = null;
      weatherSource = null;
    }
  }

  return aggregateWorldEnvironment(
    {
      clock: worldSource,
      dimension: dimensionSource,
      biome: biomeSource,
      weather: weatherSource
    },
    capturedAt
  );
}
