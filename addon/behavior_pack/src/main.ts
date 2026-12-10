import { world } from "@minecraft/server";

import { LumiCore } from "./core/lumi-core.js";
import { registerCoreModules } from "./core/register-modules.js";

const LUMI_PREFIX = "§b[LUMI]§r";

const lumi = new LumiCore();

let initialized = false;

function initializeLumi(): void {
  if (initialized) {
    return;
  }

  initialized = true;

  try {
    registerCoreModules(lumi);

    const state = lumi.start();
    const diagnostics = lumi.getDiagnostics();

    switch (state) {
      case "ready":
        world.sendMessage(
          `${LUMI_PREFIX} §aCore initialized successfully.`
        );
        break;

      case "partial":
        world.sendMessage(
          `${LUMI_PREFIX} §eCore initialized with module errors.`
        );
        break;

      case "failed":
        world.sendMessage(
          `${LUMI_PREFIX} §cCore initialization failed.`
        );
        break;

      default:
        world.sendMessage(
          `${LUMI_PREFIX} §7Core state: ${state}`
        );
    }

    console.info(
      "[LUMI] Diagnostics:",
      JSON.stringify(diagnostics)
    );
  } catch (error) {
    console.error("[LUMI] Initialization error:", error);

    world.sendMessage(
      `${LUMI_PREFIX} §cInitialization error. Check Content Log.`
    );
  }
}

world.afterEvents.worldLoad.subscribe(() => {
  initializeLumi();
});
