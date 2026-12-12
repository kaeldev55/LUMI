
import {
  readWorldEnvironmentRuntime
} from "./world-environment-runtime-bridge.js";

import type {
  WorldEnvironmentAggregateSnapshot
} from "./world-environment-aggregator.js";

export type WorldEnvironmentSessionResult =
  | {
      success: true;
      snapshot: WorldEnvironmentAggregateSnapshot;
    }
  | {
      success: false;
      error:
        | "invalid-session-source"
        | "capture-failed"
        | "invalid-capture-result";
    };

export class WorldEnvironmentSession {
  private latestSnapshot:
    | WorldEnvironmentAggregateSnapshot
    | null = null;

  capture(
    worldSource: unknown,
    playerProvider: unknown,
    capturedAt: number = Date.now()
  ): WorldEnvironmentSessionResult {
    if (
      worldSource === undefined ||
      worldSource === null
    ) {
      return {
        success: false,
        error: "invalid-session-source"
      };
    }

    try {
      const result = readWorldEnvironmentRuntime(
        worldSource,
        playerProvider,
        capturedAt
      );

      if (!result.success) {
        return {
          success: false,
          error: "capture-failed"
        };
      }

      if (
        result.snapshot.runtimeVerified !== false ||
        !Number.isFinite(result.snapshot.capturedAt)
      ) {
        return {
          success: false,
          error: "invalid-capture-result"
        };
      }

      this.latestSnapshot = result.snapshot;

      return {
        success: true,
        snapshot: result.snapshot
      };
    } catch {
      return {
        success: false,
        error: "capture-failed"
      };
    }
  }

  getLatest(): WorldEnvironmentAggregateSnapshot | null {
    if (!this.latestSnapshot) {
      return null;
    }

    return structuredClone(this.latestSnapshot);
  }

  hasSnapshot(): boolean {
    return this.latestSnapshot !== null;
  }

  clear(): void {
    this.latestSnapshot = null;
  }
}
