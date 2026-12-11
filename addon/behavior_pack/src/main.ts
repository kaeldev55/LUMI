
import { world } from "@minecraft/server";

import { LumiCore } from "./core/lumi-core.js";
import { registerCoreModules } from "./core/register-modules.js";
import { BootstrapStateManager } from "./core/bootstrap-state.js";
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

const lumi = new LumiCore();
const bootstrap = new BootstrapStateManager();

const capabilityDetector =
  new RuntimeCapabilityDetector(lumiCapabilities);

function initializeLumi(): void {
  if (!bootstrap.begin()) {
    return;
  }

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
      bootstrap.complete("ready");

      world.sendMessage(
        `${LUMI_PREFIX} §aCore initialized successfully.`
      );
    } else if (coreState === "partial") {
      bootstrap.complete("partial");

      world.sendMessage(
        `${LUMI_PREFIX} §eCore initialized with partial availability.`
      );
    } else {
      bootstrap.fail(
        new Error(`Core startup ended with state: ${coreState}`)
      );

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
      `Bootstrap state: ${bootstrap.state}`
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

    console.info(
      "[LUMI] Bootstrap:",
      JSON.stringify(bootstrap.snapshot)
    );
  } catch (error) {
    bootstrap.fail(error);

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

    console.error(
      "[LUMI] Bootstrap snapshot:",
      JSON.stringify(bootstrap.snapshot)
    );
  }
}

world.afterEvents.worldLoad.subscribe(() => {
  initializeLumi();
});
