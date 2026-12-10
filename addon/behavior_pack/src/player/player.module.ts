import { world } from "@minecraft/server";

import type { LumiModule } from "../module-registry.js";

import { PlayerDirectory } from "../../player/player-directory.js";
import { lumiCapabilities } from "../../platform/default-capabilities.js";
import { lumiLogger } from "../logger.js";

export const lumiPlayerDirectory = new PlayerDirectory(
  () => world.getAllPlayers()
);

export const playerModule: LumiModule = {
  id: "player",

  initialize(): void {
    const result = lumiPlayerDirectory.read();

    if (!result.success) {
      lumiCapabilities.update(
        "player.read",
        "unavailable",
        `Player directory initialization failed: ${result.error}.`
      );

      lumiLogger.warn(
        "player",
        "Player directory could not be initialized."
      );

      return;
    }

    lumiCapabilities.update(
      "player.read",
      "available",
      "Minecraft player listing API executed successfully."
    );

    lumiLogger.info(
      "player",
      `Player directory initialized. Detected players: ${result.snapshot.playerCount}`
    );
  }
};
