
import type {
  WorldAwarenessResult,
  WorldAwarenessContext
} from "./world-awareness-provider.js";

export interface WorldContextFormatResult {
  status: WorldAwarenessResult["status"];
  text: string;
  capturedAt: number | null;
  ageMs: number | null;
}

function cleanValue(
  value: unknown,
  fallback: string = "unknown"
): string {
  if (typeof value !== "string") {
    return fallback;
  }

  const cleaned = value
    .replace(/[\r\n\t]/g, " ")
    .trim()
    .slice(0, 100);

  return cleaned.length > 0
    ? cleaned
    : fallback;
}

function formatClock(
  timeOfDay: number
): string {
  const ticks = ((timeOfDay + 6000) % 24000 + 24000) % 24000;
  const totalMinutes = Math.floor(ticks * 60 / 1000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function formatField<T>(
  field: {
    status: "available" | "experimental" | "unavailable";
    value?: T;
    reason?: string;
    note?: string;
  },
  formatter: (value: T) => string
): string {
  if (field.status === "unavailable") {
    return `unavailable (${cleanValue(field.reason, "reason not provided")})`;
  }

  if (field.value === undefined) {
    return "unavailable (missing value)";
  }

  const value = formatter(field.value);

  if (field.status === "experimental") {
    return `experimental: ${value} (${cleanValue(field.note, "not verified")})`;
  }

  return value;
}

function formatContext(
  context: WorldAwarenessContext
): string {
  const lines: string[] = [
    "WORLD AWARENESS CONTEXT",
    `Snapshot age: ${context.ageMs} ms`,
    "Runtime verification: not verified",
    `Clock: ${formatField(context.clock, value =>
      `Day ${value.day}, ${formatClock(value.timeOfDay)}`
    )}`,
    `Dimension: ${formatField(context.dimension, value =>
      cleanValue(value.dimensionId)
    )}`,
    `Biome: ${formatField(context.biome, value =>
      cleanValue(value.biomeId)
    )}`,
    `Weather: ${formatField(context.weather, value =>
      `${value.type}; raining=${value.isRaining}; thundering=${value.isThundering}`
    )}`,
    "Use only available values. Do not infer unavailable or experimental data as confirmed facts."
  ];

  return lines.join("\n");
}

export function formatWorldAwarenessContext(
  result: WorldAwarenessResult
): WorldContextFormatResult {
  if (
    result.status === "empty" ||
    result.status === "invalid-clock"
  ) {
    return {
      status: result.status,
      text: result.status === "empty"
        ? "WORLD AWARENESS CONTEXT\nNo world snapshot is available."
        : "WORLD AWARENESS CONTEXT\nSnapshot time is invalid. Do not use world data.",
      capturedAt: null,
      ageMs: null
    };
  }

  return {
    status: result.status,
    text: formatContext(result.context),
    capturedAt: result.context.capturedAt,
    ageMs: result.context.ageMs
  };
        }
