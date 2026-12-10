
export interface PlayerVitalsReference {
  id: string;
  name: string;
  health: {
    current: number;
    maximum: number;
  };
  hunger: {
    current: number;
    maximum: number;
  };
  experience: {
    level: number;
    progress: number;
  };
}

export interface PlayerVitalsEntry {
  id: string;
  name: string;
  health: {
    current: number;
    maximum: number;
    percentage: number;
  };
  hunger: {
    current: number;
    maximum: number;
    percentage: number;
  };
  experience: {
    level: number;
    progress: number;
  };
}

export interface PlayerVitalsSnapshot {
  capturedAt: number;
  playerCount: number;
  players: PlayerVitalsEntry[];
}

export type PlayerVitalsResult =
  | {
      success: true;
      snapshot: PlayerVitalsSnapshot;
    }
  | {
      success: false;
      error:
        | "player-source-failed"
        | "invalid-player-vitals";
    };

export type PlayerVitalsSource =
  () => readonly PlayerVitalsReference[];

export type PlayerVitalsClock = () => number;

function isValidVitals(reference: PlayerVitalsReference): boolean {
  return (
    Number.isFinite(reference.health.current) &&
    Number.isFinite(reference.health.maximum) &&
    reference.health.maximum > 0 &&
    reference.health.current >= 0 &&
    reference.health.current <= reference.health.maximum &&
    Number.isInteger(reference.hunger.current) &&
    Number.isInteger(reference.hunger.maximum) &&
    reference.hunger.maximum > 0 &&
    reference.hunger.current >= 0 &&
    reference.hunger.current <= reference.hunger.maximum &&
    Number.isInteger(reference.experience.level) &&
    reference.experience.level >= 0 &&
    Number.isFinite(reference.experience.progress) &&
    reference.experience.progress >= 0 &&
    reference.experience.progress <= 1
  );
}

export class PlayerVitalsService {
  constructor(
    private readonly source: PlayerVitalsSource,
    private readonly clock: PlayerVitalsClock = () => Date.now()
  ) {}

  read(): PlayerVitalsResult {
    let references: readonly PlayerVitalsReference[];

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
        error: "invalid-player-vitals"
      };
    }

    const players: PlayerVitalsEntry[] = [];
    const seenIds = new Set<string>();

    for (const reference of references) {
      if (
        !reference ||
        typeof reference.id !== "string" ||
        typeof reference.name !== "string" ||
        !reference.health ||
        !reference.hunger ||
        !reference.experience
      ) {
        return {
          success: false,
          error: "invalid-player-vitals"
        };
      }

      const id = reference.id.trim();
      const name = reference.name.trim();

      if (
        id.length === 0 ||
        id.length > 128 ||
        name.length === 0 ||
        name.length > 64 ||
        !isValidVitals(reference)
      ) {
        return {
          success: false,
          error: "invalid-player-vitals"
        };
      }

      if (seenIds.has(id)) {
        continue;
      }

      seenIds.add(id);

      players.push({
        id,
        name,
        health: {
          current: reference.health.current,
          maximum: reference.health.maximum,
          percentage:
            (reference.health.current / reference.health.maximum) * 100
        },
        hunger: {
          current: reference.hunger.current,
          maximum: reference.hunger.maximum,
          percentage:
            (reference.hunger.current / reference.hunger.maximum) * 100
        },
        experience: {
          level: reference.experience.level,
          progress: reference.experience.progress
        }
      });
    }

    let capturedAt: number;

    try {
      capturedAt = this.clock();
    } catch {
      return {
        success: false,
        error: "invalid-player-vitals"
      };
    }

    if (!Number.isFinite(capturedAt) || capturedAt < 0) {
      return {
        success: false,
        error: "invalid-player-vitals"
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
