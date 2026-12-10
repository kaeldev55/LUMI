export interface PlayerReference {
  id: string;
  name: string;
}

export interface PlayerIdentity {
  id: string;
  name: string;
}

export interface PlayerDirectorySnapshot {
  capturedAt: number;
  playerCount: number;
  players: PlayerIdentity[];
}

export type PlayerDirectoryResult =
  | {
      success: true;
      snapshot: PlayerDirectorySnapshot;
    }
  | {
      success: false;
      error: "player-source-failed" | "invalid-player-data";
    };

export interface PlayerPosition {
  x: number;
  y: number;
  z: number;
}

export interface PlayerSnapshotReference extends PlayerReference {
  location: PlayerPosition;
  dimension: {
    id: string;
  };
}

export interface PlayerSnapshotEntry extends PlayerIdentity {
  position: PlayerPosition;
  dimensionId: string;
}

export interface PlayerDataSnapshot {
  capturedAt: number;
  playerCount: number;
  players: PlayerSnapshotEntry[];
}

export type PlayerSnapshotResult =
  | {
      success: true;
      snapshot: PlayerDataSnapshot;
    }
  | {
      success: false;
      error:
        | "player-source-failed"
        | "invalid-player-data";
    };
