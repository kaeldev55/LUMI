
import { world } from "@minecraft/server";

import type { LumiModule } from "../module-registry.js";

import { PlayerDirectory } from "../../player/player-directory.js";
import { PlayerSnapshotService } from "../../player/player-snapshot.js";
import { lumiCapabilities } from "../../platform/default-capabilities.js";
import { lumiLogger } from "../logger.js";

export const lumiPlayerDirectory = new PlayerDirectory(
  () => world.getAllPlayers()
);

export const lumiPlayerSnapshot = new PlayerSnapshotService(
  () => world.getAllPlayers()
);

export const playerModule: LumiModule = {
  id: "player",

  initialize(): void {
    const identityResult = lumiPlayerDirectory.read();

    if (!identityResult.success) {
      lumiCapabilities.update(
        "player.read",
        "unavailable",
        `Player identity initialization failed: ${identityResult.error}.`
      );

      lumiLogger.warn(
        "player",
        "Player identity could not be initialized."
      );

      return;
    }

    const snapshotResult = lumiPlayerSnapshot.read();

    if (!snapshotResult.success) {
      lumiCapabilities.update(
        "player.read",
        "unavailable",
        `Player snapshot initialization failed: ${snapshotResult.error}.`
      );

      lumiLogger.warn(
        "player",
        "Player data snapshot could not be initialized."
      );

      return;
    }

    lumiCapabilities.update(
      "player.read",
      "available",
      "Player identity, position, and dimension APIs executed successfully."
    );

    lumiLogger.info(
      "player",
      `Player snapshot initialized. Detected players: ${snapshotResult.snapshot.playerCount}`
    );

    console.info(
      "[LUMI] Player Snapshot:",
      JSON.stringify(snapshotResult.snapshot)
    );
  }
};
