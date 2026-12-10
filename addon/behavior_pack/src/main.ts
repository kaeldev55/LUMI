import { world } from "@minecraft/server";

import { LumiCore } from "./core/lumi-core.js";
import { registerCoreModules } from "./core/register-modules.js";
import { lumiLogger } from "./core/logger.js";
import { lumiPlatform } from "./platform/platform-adapter.js";

const LUMI_PREFIX = "§b[LUMI]§r";

const lumi = new LumiCore();

let initialized = false;

function initializeLumi(): void {
  if (initialized) {
    return;
  }

  initialized = true;

  try {
    lumiPlatform.markWorldReady();

    lumiLogger.info(
      "bootstrap",
      "Starting LUMI Core."
    );

    registerCoreModules(lumi);

    const state = lumi.start();
    const diagnostics = lumi.getDiagnostics();
    const platformInfo = lumiPlatform.getInfo();

    if (state === "ready") {
      world.sendMessage(
        `${LUMI_PREFIX} §aCore initialized successfully.`
      );
    } else {
      world.sendMessage(
        `${LUMI_PREFIX} §cCore state: ${state}`
      );
    }

    lumiLogger.info(
      "bootstrap",
      `Core startup completed with state: ${state}`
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
      "[LUMI] Diagnostics:",
      JSON.stringify(diagnostics)
    );
  } catch (error) {
    lumiPlatform.markUnavailable();

    lumiLogger.error(
      "bootstrap",
      error instanceof Error
        ? error.message
        : "Unknown initialization error"
    );

    world.sendMessage(
      `${LUMI_PREFIX} §cInitialization error. Check Content Log.`
    );
  }
}

world.afterEvents.worldLoad.subscribe(() => {
  initializeLumi();
});
