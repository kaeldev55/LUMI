
import {
  WorldEnvironmentSession
} from "./world-environment-session.js";

import type {
  WorldEnvironmentSessionResult
} from "./world-environment-session.js";

import {
  WorldEnvironmentQuery
} from "./world-environment-query.js";

import type {
  WorldEnvironmentQueryResult
} from "./world-environment-query.js";

export interface WorldPlayerSpawnSignal {
  subscribe(callback: (event: unknown) => void): unknown;
}

export type WorldEnvironmentPlayerProvider =
  (event?: unknown) => unknown;

export class WorldEnvironmentSessionRuntime {
  private readonly session: WorldEnvironmentSession;
  private readonly query: WorldEnvironmentQuery;
  private started = false;
  private lastResult: WorldEnvironmentSessionResult | null = null;

  constructor(
    session: WorldEnvironmentSession = new WorldEnvironmentSession(),
    maxAgeMs: number = 30_000
  ) {
    this.session = session;
    this.query = new WorldEnvironmentQuery(
      session,
      maxAgeMs
    );
  }

  start(
    spawnSignal: unknown,
    worldSource: unknown,
    playerProvider: unknown
  ): boolean {
    if (this.started) {
      return false;
    }

    if (
      typeof spawnSignal !== "object" ||
      spawnSignal === null ||
      typeof (spawnSignal as WorldPlayerSpawnSignal).subscribe !== "function"
    ) {
      return false;
    }

    if (
      typeof playerProvider !== "function" ||
      worldSource === null ||
      worldSource === undefined
    ) {
      return false;
    }

    try {
      const signal = spawnSignal as WorldPlayerSpawnSignal;
      const providePlayer =
        playerProvider as WorldEnvironmentPlayerProvider;

      signal.subscribe((event: unknown) => {
        this.capture(
          worldSource,
          () => providePlayer(event)
        );
      });

      this.started = true;

      // Initial capture. The provider may return no player yet.
      // A later playerSpawn event will refresh the snapshot.
      this.capture(
        worldSource,
        () => providePlayer()
      );

      return true;
    } catch {
      return false;
    }
  }

  capture(
    worldSource: unknown,
    playerProvider: unknown,
    capturedAt: number = Date.now()
  ): WorldEnvironmentSessionResult {
    this.lastResult = this.session.capture(
      worldSource,
      playerProvider,
      capturedAt
    );

    return this.lastResult;
  }

  getLatest() {
    return this.session.getLatest();
  }

  readEnvironment(
    now: number = Date.now()
  ): WorldEnvironmentQueryResult {
    return this.query.read(now);
  }

  getLastResult(): WorldEnvironmentSessionResult | null {
    return this.lastResult;
  }

  getMaxAgeMs(): number {
    return this.query.getMaxAgeMs();
  }

  isStarted(): boolean {
    return this.started;
  }
}
