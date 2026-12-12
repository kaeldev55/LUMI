export interface WorldBiomeLocation {
  x: number;
  y: number;
  z: number;
}

export interface WorldBiomeSource {
  location: WorldBiomeLocation;
  dimension: {
    getBiome(location: WorldBiomeLocation): {
      id: string;
    };
  };
}

export interface WorldBiomeSnapshot {
  biomeId: string;
}

export type WorldBiomeResult =
  | {
      success: true;
      snapshot: WorldBiomeSnapshot;
    }
  | {
      success: false;
      error:
        | "biome-source-unavailable"
        | "biome-source-failed"
        | "invalid-biome-data";
    };

export function readWorldBiome(
  source: unknown
): WorldBiomeResult {
  if (
    typeof source !== "object" ||
    source === null
  ) {
    return {
      success: false,
      error: "biome-source-unavailable"
    };
  }

  try {
    const candidate = source as Partial<WorldBiomeSource>;

    if (
      typeof candidate.dimension !== "object" ||
      candidate.dimension === null ||
      typeof candidate.dimension.getBiome !== "function"
    ) {
      return {
        success: false,
        error: "biome-source-unavailable"
      };
    }

    const location = candidate.location;

    if (
      typeof location !== "object" ||
      location === null ||
      !Number.isFinite(location.x) ||
      !Number.isFinite(location.y) ||
      !Number.isFinite(location.z)
    ) {
      return {
        success: false,
        error: "invalid-biome-data"
      };
    }

    const sampledLocation = {
      x: location.x,
      y: location.y,
      z: location.z
    };

    const biome = candidate.dimension.getBiome(
      sampledLocation
    );

    if (
      typeof biome !== "object" ||
      biome === null ||
      typeof biome.id !== "string" ||
      biome.id.trim().length === 0
    ) {
      return {
        success: false,
        error: "invalid-biome-data"
      };
    }

    return {
      success: true,
      snapshot: {
        biomeId: biome.id
      }
    };
  } catch {
    return {
      success: false,
      error: "biome-source-failed"
    };
  }
}
