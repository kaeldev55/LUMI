export type DataAvailabilityState =
  | "available"
  | "partial"
  | "unavailable";

export interface WorldDataAvailabilityInput {
  identityAvailable: boolean;
  positionAvailable: boolean;
  dimensionAvailable: boolean;
  healthAvailable: boolean;
  hungerAvailable: boolean;
  inventoryAvailable: boolean;
  inventoryPartial: boolean;
}

export interface WorldDataAvailability {
  identity: DataAvailabilityState;
  position: DataAvailabilityState;
  dimension: DataAvailabilityState;
  vitals: DataAvailabilityState;
  inventory: DataAvailabilityState;
  overall: DataAvailabilityState;
}

function resolveState(
  available: boolean,
  partial = false
): DataAvailabilityState {
  if (available !== true) {
    return "unavailable";
  }

  return partial === true
    ? "partial"
    : "available";
}

function resolveVitalsState(
  healthAvailable: boolean,
  hungerAvailable: boolean
): DataAvailabilityState {
  if (healthAvailable && hungerAvailable) {
    return "available";
  }

  if (healthAvailable || hungerAvailable) {
    return "partial";
  }

  return "unavailable";
}

function resolveOverallState(
  states: DataAvailabilityState[]
): DataAvailabilityState {
  const availableCount = states.filter(
    (state) => state === "available"
  ).length;

  const partialCount = states.filter(
    (state) => state === "partial"
  ).length;

  if (
    availableCount === states.length &&
    partialCount === 0
  ) {
    return "available";
  }

  if (availableCount > 0 || partialCount > 0) {
    return "partial";
  }

  return "unavailable";
}

export function createWorldDataAvailability(
  input: WorldDataAvailabilityInput
): WorldDataAvailability {
  if (
    typeof input !== "object" ||
    input === null
  ) {
    return {
      identity: "unavailable",
      position: "unavailable",
      dimension: "unavailable",
      vitals: "unavailable",
      inventory: "unavailable",
      overall: "unavailable"
    };
  }

  const identity = resolveState(
    input.identityAvailable === true
  );

  const position = resolveState(
    input.positionAvailable === true
  );

  const dimension = resolveState(
    input.dimensionAvailable === true
  );

  const vitals = resolveVitalsState(
    input.healthAvailable === true,
    input.hungerAvailable === true
  );

  const inventory = resolveState(
    input.inventoryAvailable === true,
    input.inventoryPartial === true
  );

  const overall = resolveOverallState([
    identity,
    position,
    dimension,
    vitals,
    inventory
  ]);

  return {
    identity,
    position,
    dimension,
    vitals,
    inventory,
    overall
  };
}
