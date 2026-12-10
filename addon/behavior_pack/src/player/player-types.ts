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
