import type { LumiModule } from "../module-registry.js";

import { WorldRuntimeAdapter } from "../../world/world-runtime-adapter.js";
import type { CapabilityRegistry } from "../../platform/capability-registry.js";
import { lumiCapabilities } from "../../platform/default-capabilities.js";
import { lumiLogger } from "../logger.js";

type WorldAdapter = Pick<
  WorldRuntimeAdapter,
  "hasSource" | "isRuntimeVerified" | "read"
>;

type WorldCapabilitySink = Pick<
  CapabilityRegistry,
  "update"
>;

type WorldModuleLogger = Pick<
  typeof lumiLogger,
  "info" | "warn"
>;

export function createWorldModule(
  adapter: WorldAdapter = new WorldRuntimeAdapter(),
  capabilities: WorldCapabilitySink = lumiCapabilities,
  logger: WorldModuleLogger = lumiLogger
): LumiModule {
  return {
    id: "world",

    initialize(): void {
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
  };
}

export const worldModule = createWorldModule();
