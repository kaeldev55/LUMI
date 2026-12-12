import {
  isValidWorldEnvironmentSnapshot,
  type WorldEnvironment,
  type WorldEnvironmentSnapshot
} from "./world-types.js";

export type WorldEnvironmentSource = () => WorldEnvironment;
export type WorldEnvironmentClock = () => number;

export type WorldEnvironmentResult =
  | {
      success: true;
      snapshot: WorldEnvironmentSnapshot;
    }
  | {
      success: false;
      error:
        | "world-source-failed"
        | "invalid-world-data";
    };

export class WorldEnvironmentService {
  private readonly source: WorldEnvironmentSource;
  private readonly clock: WorldEnvironmentClock;

  constructor(
    source: WorldEnvironmentSource,
    clock: WorldEnvironmentClock = () => Date.now()
  ) {
    if (typeof source !== "function") {
      throw new Error("Invalid world environment source.");
    }

    if (typeof clock !== "function") {
      throw new Error("Invalid world environment clock.");
    }

    this.source = source;
    this.clock = clock;
  }

  read(): WorldEnvironmentResult {
    try {
      const environment = this.source();

      if (
        typeof environment !== "object" ||
        environment === null
      ) {
        return {
          success: false,
          error: "invalid-world-data"
        };
      }

      const capturedAt = this.clock();

      const snapshot: WorldEnvironmentSnapshot = {
        capturedAt,
        environment: {
          dimensionId: environment.dimensionId,
          timeOfDay: environment.timeOfDay,
          day: environment.day,
          biomeId: environment.biomeId,
          weather: {
            isRaining: environment.weather?.isRaining,
            isThundering: environment.weather?.isThundering
          }
        }
      };

      if (!isValidWorldEnvironmentSnapshot(snapshot)) {
        return {
          success: false,
          error: "invalid-world-data"
        };
      }

      return {
        success: true,
        snapshot
      };
    } catch {
      return {
        success: false,
        error: "world-source-failed"
      };
    }
  }
}
