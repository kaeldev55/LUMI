
import {
  WorldEnvironmentService,
  type WorldEnvironmentClock,
  type WorldEnvironmentSource
} from "./world-environment.js";

import type {
  WorldEnvironmentSnapshot
} from "./world-types.js";

export type WorldRuntimeAdapterResult =
  | {
      success: true;
      snapshot: WorldEnvironmentSnapshot;
    }
  | {
      success: false;
      error:
        | "runtime-source-unavailable"
        | "world-source-failed"
        | "invalid-world-data";
    };

export class WorldRuntimeAdapter {
  private readonly service: WorldEnvironmentService | null;

  constructor(
    source: WorldEnvironmentSource | null = null,
    clock?: WorldEnvironmentClock
  ) {
    this.service = source
      ? new WorldEnvironmentService(source, clock)
      : null;
  }

  isAvailable(): boolean {
    return this.service !== null;
  }

  read(): WorldRuntimeAdapterResult {
    if (!this.service) {
      return {
        success: false,
        error: "runtime-source-unavailable"
      };
    }

    return this.service.read();
  }
}
