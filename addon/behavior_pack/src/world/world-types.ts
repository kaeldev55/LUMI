
export interface WorldWeatherState {
  isRaining: boolean;
  isThundering: boolean;
}

export interface WorldEnvironment {
  dimensionId: string;
  timeOfDay: number;
  day: number;
  biomeId: string | null;
  weather: WorldWeatherState;
}

export interface WorldEnvironmentSnapshot {
  capturedAt: number;
  environment: WorldEnvironment;
}

export function isValidWorldEnvironmentSnapshot(
  value: unknown
): value is WorldEnvironmentSnapshot {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const snapshot = value as Record<string, unknown>;

  if (
    typeof snapshot.capturedAt !== "number" ||
    !Number.isFinite(snapshot.capturedAt) ||
    snapshot.capturedAt < 0
  ) {
    return false;
  }

  if (
    typeof snapshot.environment !== "object" ||
    snapshot.environment === null
  ) {
    return false;
  }

  const environment =
    snapshot.environment as Record<string, unknown>;

  if (
    typeof environment.dimensionId !== "string" ||
    environment.dimensionId.trim().length === 0
  ) {
    return false;
  }

  if (
    typeof environment.timeOfDay !== "number" ||
    !Number.isFinite(environment.timeOfDay) ||
    environment.timeOfDay < 0 ||
    environment.timeOfDay >= 24000
  ) {
    return false;
  }

  if (
    typeof environment.day !== "number" ||
    !Number.isInteger(environment.day) ||
    environment.day < 0
  ) {
    return false;
  }

  if (
    environment.biomeId !== null &&
    (
      typeof environment.biomeId !== "string" ||
      environment.biomeId.trim().length === 0
    )
  ) {
    return false;
  }

  if (
    typeof environment.weather !== "object" ||
    environment.weather === null
  ) {
    return false;
  }

  const weather =
    environment.weather as Record<string, unknown>;

  return (
    typeof weather.isRaining === "boolean" &&
    typeof weather.isThundering === "boolean"
  );
}
