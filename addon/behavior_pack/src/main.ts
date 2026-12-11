
import { world } from "@minecraft/server";

import { LumiCore } from "./core/lumi-core.js";
import { registerCoreModules } from "./core/register-modules.js";
import { lumiLogger } from "./core/logger.js";
import { BootstrapStateManager } from "./core/bootstrap-state.js";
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

function safeLogError(message: string, error: unknown): void {
  try {
    console.error(`[LUMI] ${message}`, error);
  } catch {
    // Logging must never interrupt bootstrap recovery.
  }
}

function safeSendMessage(message: string): void {
  try {
    world.sendMessage(message);
  } catch (error) {
    safeLogError("Unable to send world message.", error);
  }
}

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

    const capabilityResults = capabilityDetector.detect(
      createRuntimeCapabilityChecks(worldApi)
    );

    for (const result of capabilityResults) {
      lumiLogger.info(
        "capability",
        `${result.id}: ${
          result.available
            ? "available"
            : "unavailable"
        }`
      );
    }

    registerCoreModules(lumi);

    const coreState = lumi.start();

    if (coreState === "failed") {
      throw new Error(
        "LUMI Core startup failed."
      );
    }

    const bootstrapResult =
      coreState === "partial"
        ? "partial"
        : "ready";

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

    safeSendMessage(
      bootstrapResult === "ready"
        ? `${LUMI_PREFIX} §aCore initialized successfully.`
        : `${LUMI_PREFIX} §eCore initialized with partial functionality.`
    );

    bootstrap.complete(bootstrapResult);

    console.info(
      "[LUMI] Bootstrap state:",
      JSON.stringify(bootstrap.snapshot)
    );
  } catch (error) {
    if (bootstrap.isRunning) {
      try {
        bootstrap.fail(error);
      } catch (stateError) {
        safeLogError(
          "Unable to update bootstrap failure state.",
          stateError
        );
      }
    }

    try {
      lumiPlatform.markUnavailable();
    } catch (platformError) {
      safeLogError(
        "Unable to update platform availability.",
        platformError
      );
    }

    safeLogError(
      "Bootstrap initialization failed.",
      error
    );

    safeSendMessage(
      `${LUMI_PREFIX} §cInitialization error. Check Content Log.`
    );

    console.info(
      "[LUMI] Bootstrap snapshot:",
      JSON.stringify(bootstrap.snapshot)
    );
  }
}

world.afterEvents.worldLoad.subscribe(() => {
  initializeLumi();
});
