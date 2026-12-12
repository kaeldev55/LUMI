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
    if (source !== null && typeof source !== "function") {
      throw new Error("Invalid world runtime source.");
    }

    if (clock !== undefined && typeof clock !== "function") {
      throw new Error("Invalid world runtime clock.");
    }

    this.service = source
      ? new WorldEnvironmentService(source, clock)
      : null;
  }

  hasSource(): boolean {
    return this.service !== null;
  }

  isRuntimeVerified(): boolean {
    return false;
  }

  isAvailable(): boolean {
    return this.isRuntimeVerified();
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
