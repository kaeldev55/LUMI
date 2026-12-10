import { world } from "@minecraft/server";

const LUMI_PREFIX = "§b[LUMI]§r";

function initializeLumi(): void {
  world.sendMessage(
    `${LUMI_PREFIX} §fCore loaded. §7Local foundation is ready.`
  );
}

world.afterEvents.worldLoad.subscribe(() => {
  initializeLumi();
});
