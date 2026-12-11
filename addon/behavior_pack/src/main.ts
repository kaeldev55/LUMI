
import { world } from "@minecraft/server";

import { LumiCore } from "./core/lumi-core.js";
import { registerCoreModules } from "./core/register-modules.js";
import { lumiLogger } from "./core/logger.js";
import { lumiPlatform } from "./platform/platform-adapter.js";
import { lumiCapabilities } from "./platform/default-capabilities.js";
import {
  RuntimeCapabilityDetector
} from "./platform/runtime-capability-detector.js";
import {
  createRuntimeCapabilityChecks
} from "./platform/runtime-checks.js";

const LUMI_PREFIX = "§b[LUMI]§r";

type BootstrapState =
  | "idle"
  | "starting"
  | "ready"
  | "partial"
  | "failed";

const lumi = new LumiCore();

const capabilityDetector =
  new RuntimeCapabilityDetector(lumiCapabilities);

let bootstrapState: BootstrapState = "idle";

function initializeLumi(): void {
  // Prevent duplicate or overlapping bootstrap attempts.
  if (bootstrapState !== "idle") {
    return;
  }

  bootstrapState = "starting";

  try {
    lumiPlatform.markWorldReady();

    lumiLogger.info(
      "bootstrap",
      "Starting LUMI Core."
    );

    const worldApi = world as unknown as {
      afterEvents?: {
        worldLoad?: unknown;
      };
      getAllPlayers?: unknown;
      getDimension?: unknown;
    };

    const capabilityResults =
      capabilityDetector.detect(
        createRuntimeCapabilityChecks(worldApi)
      );

    for (const result of capabilityResults) {
      lumiLogger.info(
        "capability",
        `${result.id}: ${result.available ? "available" : "unavailable"}`
      );
    }

    registerCoreModules(lumi);

    const coreState = lumi.start();

    if (coreState === "ready") {
      bootstrapState = "ready";

      world.sendMessage(
        `${LUMI_PREFIX} §aCore initialized successfully.`
      );
    } else if (coreState === "partial") {
      bootstrapState = "partial";

      world.sendMessage(
        `${LUMI_PREFIX} §eCore initialized with partial availability.`
      );
    } else {
      bootstrapState = "failed";

      world.sendMessage(
        `${LUMI_PREFIX} §cCore startup failed. Check Content Log.`
      );
    }

    const diagnostics = lumi.getDiagnostics();
    const platformInfo = lumiPlatform.getInfo();

    lumiLogger.info(
      "bootstrap",
      `Core startup completed with state: ${coreState}`
    );

    lumiLogger.info(
      "bootstrap",
      `Registered modules: ${lumi.getModuleCount()}`
    );

    console.info(
      "[LUMI] Platform:",
      JSON.stringify(platformInfo)
    );

    console.info(
      "[LUMI] Capabilities:",
      JSON.stringify(lumiCapabilities.list())
    );

    console.info(
      "[LUMI] Diagnostics:",
      JSON.stringify(diagnostics)
    );
  } catch (error) {
    bootstrapState = "failed";

    lumiPlatform.markUnavailable();

    const message =
      error instanceof Error
        ? error.message
        : "Unknown initialization error";

    lumiLogger.error(
      "bootstrap",
      message
    );

    world.sendMessage(
      `${LUMI_PREFIX} §cInitialization error. Check Content Log.`
    );
  }
}

world.afterEvents.worldLoad.subscribe(() => {
  initializeLumi();
});
