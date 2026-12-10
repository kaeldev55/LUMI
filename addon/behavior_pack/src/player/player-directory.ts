import type {
  PlayerDirectoryResult,
  PlayerIdentity,
  PlayerReference
} from "./player-types.js";

export type PlayerIdentitySource =
  () => readonly PlayerReference[];

export type PlayerClock = () => number;

export class PlayerDirectory {
  constructor(
    private readonly source: PlayerIdentitySource,
    private readonly clock: PlayerClock = () => Date.now()
  ) {}

  read(): PlayerDirectoryResult {
    let references: readonly PlayerReference[];

    try {
      references = this.source();
    } catch {
      return {
        success: false,
        error: "player-source-failed"
      };
    }

    if (!Array.isArray(references)) {
      return {
        success: false,
        error: "invalid-player-data"
      };
    }

    const players: PlayerIdentity[] = [];
    const seenIds = new Set<string>();

    for (const reference of references) {
      if (
        !reference ||
        typeof reference.id !== "string" ||
        typeof reference.name !== "string"
      ) {
        return {
          success: false,
          error: "invalid-player-data"
        };
      }

      const id = reference.id.trim();
      const name = reference.name.trim();

      if (
        id.length === 0 ||
        id.length > 128 ||
        name.length === 0 ||
        name.length > 64
      ) {
        return {
          success: false,
          error: "invalid-player-data"
        };
      }

      if (seenIds.has(id)) {
        continue;
      }

      seenIds.add(id);

      players.push({
        id,
        name
      });
    }

    let capturedAt: number;

    try {
      capturedAt = this.clock();
    } catch {
      return {
        success: false,
        error: "invalid-player-data"
      };
    }

    if (!Number.isFinite(capturedAt) || capturedAt < 0) {
      return {
        success: false,
        error: "invalid-player-data"
      };
    }

    return {
      success: true,
      snapshot: {
        capturedAt,
        playerCount: players.length,
        players
      }
    };
  }
}
