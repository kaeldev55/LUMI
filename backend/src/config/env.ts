
function readPositiveInteger(
  name: string,
  fallback: number,
  maximum: number,
): number {
  const raw = process.env[name]?.trim();

  if (!raw) {
    return fallback;
  }

  if (!/^\d+$/.test(raw)) {
    throw new Error(`${name} must be a positive integer.`);
  }

  const value = Number(raw);

  if (
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > maximum
  ) {
    throw new Error(`${name} is outside the allowed range.`);
  }

  return value;
}

export function getDailyRequestLimit(): number {
  return readPositiveInteger(
    "LUMI_DAILY_REQUEST_LIMIT",
    20,
    1_000_000,
  );
}

export function getGlobalDailyRequestLimit(): number {
  return readPositiveInteger(
    "LUMI_GLOBAL_DAILY_LIMIT",
    500,
    100_000_000,
  );
}

export function getPort(): number {
  return readPositiveInteger(
    "PORT",
    3000,
    65535,
  );
}
