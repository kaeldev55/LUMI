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
    const snapshotResult = lumiPlayerSnapshot.read();

    if (!identityResult.success || !snapshotResult.success) {
      const error = !identityResult.success
        ? identityResult.error
        : snapshotResult.error;

      lumiCapabilities.update(
        "player.read",
        "unavailable",
        `Player data initialization failed: ${error}.`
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
