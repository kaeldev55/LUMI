
import type { LumiModule } from "../module-registry.js";

import { WorldRuntimeAdapter } from "../../world/world-runtime-adapter.js";
import type { CapabilityRegistry } from "../../platform/capability-registry.js";
import { lumiCapabilities } from "../../platform/default-capabilities.js";
import { lumiLogger } from "../logger.js";

type WorldAdapter = Pick<
  WorldRuntimeAdapter,
  "isAvailable" | "read"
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
      if (!adapter.isAvailable()) {
        capabilities.update(
          "world.read",
          "unverified",
          "No verified Minecraft world data source is connected."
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
          "An injected world source exists, but runtime integration is not verified."
        );

        logger.warn(
          "world",
          `World environment snapshot failed: ${result.error}.`
        );

        return;
      }

      capabilities.update(
        "world.read",
        "unverified",
        "World snapshot service is available through an injected source; Minecraft runtime integration is not verified."
      );

      logger.info(
        "world",
        `Injected world snapshot received for ${result.snapshot.environment.dimensionId}.`
      );

      console.info(
        "[LUMI] World Environment Snapshot:",
        JSON.stringify(result.snapshot)
      );
    }
  };
}

export const worldModule = createWorldModule();
