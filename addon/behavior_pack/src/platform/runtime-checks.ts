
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
      probe: () =>
        typeof worldApi.afterEvents?.worldLoad === "object" &&
        worldApi.afterEvents.worldLoad !== null
    }
  ];
}
