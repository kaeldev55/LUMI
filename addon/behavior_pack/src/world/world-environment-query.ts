
import {
  WorldEnvironmentSession
} from "./world-environment-session.js";

import type {
  WorldEnvironmentAggregateSnapshot
} from "./world-environment-aggregator.js";

export type WorldEnvironmentQueryResult =
  | {
      status: "empty";
      snapshot: null;
    }
  | {
      status: "stale";
      snapshot: WorldEnvironmentAggregateSnapshot;
      ageMs: number;
    }
  | {
      status: "fresh";
      snapshot: WorldEnvironmentAggregateSnapshot;
      ageMs: number;
    }
  | {
      status: "invalid-clock";
      snapshot: null;
    };

export class WorldEnvironmentQuery {
  private readonly session: WorldEnvironmentSession;
  private readonly maxAgeMs: number;

  constructor(
    session: WorldEnvironmentSession,
    maxAgeMs: number = 30_000
  ) {
    if (
      !Number.isSafeInteger(maxAgeMs) ||
      maxAgeMs < 0
    ) {
      throw new Error("Invalid environment snapshot age limit.");
    }

    this.session = session;
    this.maxAgeMs = maxAgeMs;
  }

  read(
    now: number = Date.now()
  ): WorldEnvironmentQueryResult {
    if (!Number.isFinite(now) || now < 0) {
      return {
        status: "invalid-clock",
        snapshot: null
      };
    }

    const snapshot = this.session.getLatest();

    if (!snapshot) {
      return {
        status: "empty",
        snapshot: null
      };
    }

    const ageMs = now - snapshot.capturedAt;

    if (!Number.isFinite(ageMs) || ageMs < 0) {
      return {
        status: "invalid-clock",
        snapshot: null
      };
    }

    if (ageMs > this.maxAgeMs) {
      return {
        status: "stale",
        snapshot,
        ageMs
      };
    }

    return {
      status: "fresh",
      snapshot,
      ageMs
    };
  }

  getMaxAgeMs(): number {
    return this.maxAgeMs;
  }
  }
