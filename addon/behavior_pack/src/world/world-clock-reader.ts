export interface WorldClockSource {
  getTimeOfDay(): number;
  getDay(): number;
}

export interface WorldClockSnapshot {
  timeOfDay: number;
  day: number;
}

export type WorldClockResult =
  | {
      success: true;
      snapshot: WorldClockSnapshot;
    }
  | {
      success: false;
      error:
        | "clock-source-unavailable"
        | "clock-source-failed"
        | "invalid-clock-data";
    };

export function readWorldClock(
  source: unknown
): WorldClockResult {
  if (
    typeof source !== "object" ||
    source === null
  ) {
    return {
      success: false,
      error: "clock-source-unavailable"
    };
  }

  try {
    const candidate = source as Partial<WorldClockSource>;

    if (
      typeof candidate.getTimeOfDay !== "function" ||
      typeof candidate.getDay !== "function"
    ) {
      return {
        success: false,
        error: "clock-source-unavailable"
      };
    }

    const timeOfDay = candidate.getTimeOfDay();
    const day = candidate.getDay();

    if (
      !Number.isSafeInteger(timeOfDay) ||
      timeOfDay < 0 ||
      timeOfDay >= 24000 ||
      !Number.isSafeInteger(day) ||
      day < 0
    ) {
      return {
        success: false,
        error: "invalid-clock-data"
      };
    }

    return {
      success: true,
      snapshot: {
        timeOfDay,
        day
      }
    };
  } catch {
    return {
      success: false,
      error: "clock-source-failed"
    };
  }
}
