export interface WorldDimensionSource {
  dimension: {
    id: string;
  };
}

export interface WorldDimensionSnapshot {
  dimensionId: string;
}

export type WorldDimensionResult =
  | {
      success: true;
      snapshot: WorldDimensionSnapshot;
    }
  | {
      success: false;
      error:
        | "dimension-source-unavailable"
        | "dimension-source-failed"
        | "invalid-dimension-data";
    };

export function readWorldDimension(
  source: unknown
): WorldDimensionResult {
  if (
    typeof source !== "object" ||
    source === null
  ) {
    return {
      success: false,
      error: "dimension-source-unavailable"
    };
  }

  try {
    const candidate = source as Partial<WorldDimensionSource>;

    if (
      typeof candidate.dimension !== "object" ||
      candidate.dimension === null
    ) {
      return {
        success: false,
        error: "dimension-source-unavailable"
      };
    }

    const dimensionId = candidate.dimension.id;

    if (
      typeof dimensionId !== "string" ||
      dimensionId.trim().length === 0
    ) {
      return {
        success: false,
        error: "invalid-dimension-data"
      };
    }

    return {
      success: true,
      snapshot: {
        dimensionId
      }
    };
  } catch {
    return {
      success: false,
      error: "dimension-source-failed"
    };
  }
}
