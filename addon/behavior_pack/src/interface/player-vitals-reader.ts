
export interface PlayerVitalsSnapshot {
  health: number | null;
  hunger: number | null;
  healthAvailable: boolean;
  hungerAvailable: boolean;
}

interface ComponentReader {
  getComponent?: (id: string) => unknown;
}

interface NumericComponent {
  currentValue?: unknown;
}

function readCurrentValue(
  player: unknown,
  componentId: string
): number | null {
  if (
    typeof player !== "object" ||
    player === null
  ) {
    return null;
  }

  const candidate = player as ComponentReader;

  if (typeof candidate.getComponent !== "function") {
    return null;
  }

  try {
    const component = candidate.getComponent(componentId);

    if (
      typeof component !== "object" ||
      component === null
    ) {
      return null;
    }

    const value = (component as NumericComponent).currentValue;

    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < 0
    ) {
      return null;
    }

    return value;
  } catch {
    return null;
  }
}

export function readPlayerVitals(
  player: unknown
): PlayerVitalsSnapshot {
  const health = readCurrentValue(
    player,
    "minecraft:health"
  );

  const hunger = readCurrentValue(
    player,
    "minecraft:hunger"
  );

  return {
    health,
    hunger,
    healthAvailable: health !== null,
    hungerAvailable: hunger !== null
  };
}
