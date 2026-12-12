
import type {
  WorldEnvironmentAggregateSnapshot
} from "./world-environment-aggregator.js";

import type {
  WorldEnvironmentQueryResult
} from "./world-environment-query.js";

export interface WorldAwarenessQuerySource {
  readEnvironment(now?: number): WorldEnvironmentQueryResult;
}

export interface WorldAwarenessContext {
  capturedAt: number;
  ageMs: number;
  runtimeVerified: false;
  clock: WorldEnvironmentAggregateSnapshot["clock"];
  dimension: WorldEnvironmentAggregateSnapshot["dimension"];
  biome: WorldEnvironmentAggregateSnapshot["biome"];
  weather: WorldEnvironmentAggregateSnapshot["weather"];
}

export type WorldAwarenessResult =
  | {
      status: "empty";
      context: null;
    }
  | {
      status: "invalid-clock";
      context: null;
    }
  | {
      status: "stale";
      context: WorldAwarenessContext;
    }
  | {
      status: "fresh";
      context: WorldAwarenessContext;
    };

export class WorldAwarenessProvider {
  private readonly source: WorldAwarenessQuerySource;

  constructor(source: WorldAwarenessQuerySource) {
    if (
      typeof source !== "object" ||
      source === null ||
      typeof source.readEnvironment !== "function"
    ) {
      throw new Error("Invalid world awareness query source.");
    }

    this.source = source;
  }

  read(now?: number): WorldAwarenessResult {
    const result = this.source.readEnvironment(now);

    if (
      result.status === "empty" ||
      result.status === "invalid-clock"
    ) {
      return {
        status: result.status,
        context: null
      };
    }

    const snapshot = result.snapshot;

    const context: WorldAwarenessContext = {
      capturedAt: snapshot.capturedAt,
      ageMs: result.ageMs,
      runtimeVerified: false,
      clock: snapshot.clock,
      dimension: snapshot.dimension,
      biome: snapshot.biome,
      weather: snapshot.weather
    };

    return {
      status: result.status,
      context
    };
  }
}
