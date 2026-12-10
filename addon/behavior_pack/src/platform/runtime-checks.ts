import type {
  RuntimeCapabilityCheck
} from "./runtime-capability-detector.js";

export interface MinecraftWorldApiSurface {
  afterEvents?: {
    worldLoad?: unknown;
  };
  getAllPlayers?: unknown;
  getDimension?: unknown;
}

export function createRuntimeCapabilityChecks(
  worldApi: MinecraftWorldApiSurface
): RuntimeCapabilityCheck[] {
  return [
    {
      id: "world.events",
      description: "World lifecycle event API detected.",
      probe: () => typeof worldApi.afterEvents?.worldLoad === "object"
        && worldApi.afterEvents?.worldLoad !== null
    },
    {
      id: "player.read",
      description: "Player listing API detected; player data integration is still pending.",
      probe: () => typeof worldApi.getAllPlayers === "function"
    },
    {
      id: "world.read",
      description: "Dimension access API detected; world data integration is still pending.",
      probe: () => typeof worldApi.getDimension === "function"
    }
  ];
}
