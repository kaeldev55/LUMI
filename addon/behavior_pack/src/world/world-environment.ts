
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
  constructor(
    private readonly source: WorldEnvironmentSource,
    private readonly clock: WorldEnvironmentClock = () => Date.now()
  ) {}

  read(): WorldEnvironmentResult {
    let environment: WorldEnvironment;

    try {
      environment = this.source();
    } catch {
      return {
        success: false,
        error: "world-source-failed"
      };
    }

    let capturedAt: number;

    try {
      capturedAt = this.clock();
    } catch {
      return {
        success: false,
        error: "invalid-world-data"
      };
    }

    const snapshot: WorldEnvironmentSnapshot = {
      capturedAt,
      environment: {
        dimensionId: environment?.dimensionId,
        timeOfDay: environment?.timeOfDay,
        day: environment?.day,
        biomeId: environment?.biomeId,
        weather: {
          isRaining: environment?.weather?.isRaining,
          isThundering: environment?.weather?.isThundering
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
  }
}
