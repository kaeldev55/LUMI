import { world } from "@minecraft/server";
import { LumiCore } from "./core/lumi-core.js";

const LUMI_PREFIX = "§b[LUMI]§r";

const lumi = new LumiCore();

let initialized = false;

function initializeLumi(): void {
  if (initialized) {
    return;
  }

  initialized = true;

  const state = lumi.start();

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

  console.info("[LUMI] Core state:", state);
  console.info(
    "[LUMI] Registered modules:",
    lumi.getModuleCount()
  );
}

world.afterEvents.worldLoad.subscribe(() => {
  initializeLumi();
});
