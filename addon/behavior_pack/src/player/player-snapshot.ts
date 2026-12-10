import type {
  PlayerDataSnapshot,
  PlayerPosition,
  PlayerSnapshotEntry,
  PlayerSnapshotReference,
  PlayerSnapshotResult
} from "./player-types.js";

export type PlayerSnapshotSource =
  () => readonly PlayerSnapshotReference[];

export type PlayerSnapshotClock = () => number;

function isValidPosition(
  position: PlayerPosition
): boolean {
  return (
    Number.isFinite(position.x) &&
    Number.isFinite(position.y) &&
    Number.isFinite(position.z)
  );
}

export class PlayerSnapshotService {
  constructor(
    private readonly source: PlayerSnapshotSource,
    private readonly clock: PlayerSnapshotClock = () => Date.now()
  ) {}

  read(): PlayerSnapshotResult {
    let references: readonly PlayerSnapshotReference[];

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

    const players: PlayerSnapshotEntry[] = [];
    const seenIds = new Set<string>();

    for (const reference of references) {
      if (
        !reference ||
        typeof reference.id !== "string" ||
        typeof reference.name !== "string" ||
        !reference.location ||
        !reference.dimension ||
        typeof reference.dimension.id !== "string"
      ) {
        return {
          success: false,
          error: "invalid-player-data"
        };
      }

      const id = reference.id.trim();
      const name = reference.name.trim();
      const dimensionId = reference.dimension.id.trim();

      if (
        id.length === 0 ||
        id.length > 128 ||
        name.length === 0 ||
        name.length > 64 ||
        dimensionId.length === 0 ||
        dimensionId.length > 128 ||
        !isValidPosition(reference.location)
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
        name,
        position: {
          x: reference.location.x,
          y: reference.location.y,
          z: reference.location.z
        },
        dimensionId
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

    const snapshot: PlayerDataSnapshot = {
      capturedAt,
      playerCount: players.length,
      players
    };

    return {
      success: true,
      snapshot
    };
  }
}
