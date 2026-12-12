
import type { LumiModule } from "../module-registry.js";

import { WorldRuntimeAdapter } from "../../world/world-runtime-adapter.js";

import type {
  WorldAwarenessResult
} from "../../world/world-awareness-provider.js";

import type { CapabilityRegistry } from "../../platform/capability-registry.js";
import { lumiCapabilities } from "../../platform/default-capabilities.js";
import { lumiLogger } from "../logger.js";

type WorldAdapter = Pick<
  WorldRuntimeAdapter,
  "hasSource" | "isRuntimeVerified" | "read"
>;

export interface WorldAwarenessReader {
  read(now?: number): WorldAwarenessResult;
}

type WorldSource = WorldAdapter | WorldAwarenessReader;

type WorldCapabilitySink = Pick<
  CapabilityRegistry,
  "update"
>;

type WorldModuleLogger = Pick<
  typeof lumiLogger,
  "info" | "warn"
>;

function isAwarenessReader(
  source: WorldSource
): source is WorldAwarenessReader {
  return (
    typeof source === "object" &&
    source !== null &&
    !("hasSource" in source) &&
    "read" in source &&
    typeof source.read === "function"
  );
}

function countFields(result: WorldAwarenessResult): {
  available: number;
  experimental: number;
  unavailable: number;
} {
  if (!result.context) {
    return {
      available: 0,
      experimental: 0,
      unavailable: 4
    };
  }

  const fields = [
    result.context.clock,
    result.context.dimension,
    result.context.biome,
    result.context.weather
  ];

  return {
    available: fields.filter(
      field => field.status === "available"
    ).length,

    experimental: fields.filter(
      field => field.status === "experimental"
    ).length,

    unavailable: fields.filter(
      field => field.status === "unavailable"
    ).length
  };
}

function initializeAwarenessReader(
  source: WorldAwarenessReader,
  capabilities: WorldCapabilitySink,
  logger: WorldModuleLogger
): void {
  let result: WorldAwarenessResult;

  try {
    result = source.read();
  } catch {
    capabilities.update(
      "world.read",
      "unverified",
      "World awareness provider failed while reading its snapshot."
    );

    logger.warn(
      "world",
      "World awareness provider read failed."
    );

    return;
  }

  const counts = countFields(result);

  const reason =
    `Runtime unverified. Snapshot: ${result.status}. ` +
    `Available: ${counts.available}, ` +
    `experimental: ${counts.experimental}, ` +
    `unavailable: ${counts.unavailable}.`;

  capabilities.update(
    "world.read",
    "unverified",
    reason
  );

  if (
    result.status === "empty" ||
    result.status === "invalid-clock"
  ) {
    logger.warn(
      "world",
      `World awareness has no usable snapshot: ${result.status}.`
    );

    return;
  }

  logger.info(
    "world",
    `World awareness initialized. ${reason}`
  );
}

function initializeLegacyAdapter(
  adapter: WorldAdapter,
  capabilities: WorldCapabilitySink,
  logger: WorldModuleLogger
): void {
  if (!adapter.hasSource()) {
    capabilities.update(
      "world.read",
      "unverified",
      "No world environment source is connected."
    );

    logger.warn(
      "world",
      "World environment source is not connected."
    );

    return;
  }

  const result = adapter.read();

  if (!result.success) {
    capabilities.update(
      "world.read",
      "unverified",
      `World source could not provide valid data: ${result.error}.`
    );

    logger.warn(
      "world",
      `World environment snapshot failed: ${result.error}.`
    );

    return;
  }

  if (!adapter.isRuntimeVerified()) {
    capabilities.update(
      "world.read",
      "unverified",
      "An injected world source returned data, but Minecraft runtime integration is not verified."
    );

    logger.info(
      "world",
      `Unverified world snapshot received for ${result.snapshot.environment.dimensionId}.`
    );

    return;
  }

  capabilities.update(
    "world.read",
    "available",
    "Verified Minecraft world environment source is connected."
  );

  logger.info(
    "world",
    `Verified world snapshot received for ${result.snapshot.environment.dimensionId}.`
  );
}

export function createWorldModule(
  source: WorldSource = new WorldRuntimeAdapter(),
  capabilities: WorldCapabilitySink = lumiCapabilities,
  logger: WorldModuleLogger = lumiLogger
): LumiModule {
  return {
    id: "world",

    initialize(): void {
      if (isAwarenessReader(source)) {
        initializeAwarenessReader(
          source,
          capabilities,
          logger
        );

        return;
      }

      initializeLegacyAdapter(
        source,
        capabilities,
        logger
      );
    }
  };
}

export const worldModule = createWorldModule();
