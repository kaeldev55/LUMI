export type WorldWeatherType =
  | "Clear"
  | "Rain"
  | "Thunder";

export interface WorldWeatherSource {
  getWeather(): string;
}

export interface WorldWeatherSnapshot {
  type: WorldWeatherType;
  isRaining: boolean;
  isThundering: boolean;
}

export type WorldWeatherResult =
  | {
      success: true;
      snapshot: WorldWeatherSnapshot;
    }
  | {
      success: false;
      error:
        | "weather-source-unavailable"
        | "weather-source-failed"
        | "invalid-weather-data";
    };

export function readWorldWeather(
  source: unknown
): WorldWeatherResult {
  if (
    typeof source !== "object" ||
    source === null
  ) {
    return {
      success: false,
      error: "weather-source-unavailable"
    };
  }

  try {
    const candidate = source as Partial<WorldWeatherSource>;

    if (typeof candidate.getWeather !== "function") {
      return {
        success: false,
        error: "weather-source-unavailable"
      };
    }

    const weather = candidate.getWeather();

    if (
      weather !== "Clear" &&
      weather !== "Rain" &&
      weather !== "Thunder"
    ) {
      return {
        success: false,
        error: "invalid-weather-data"
      };
    }

    return {
      success: true,
      snapshot: {
        type: weather,
        isRaining:
          weather === "Rain" ||
          weather === "Thunder",
        isThundering: weather === "Thunder"
      }
    };
  } catch {
    return {
      success: false,
      error: "weather-source-failed"
    };
  }
      }
