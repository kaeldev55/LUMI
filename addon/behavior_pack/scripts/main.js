
import { world } from "@minecraft/server";

const LUMI_PREFIX = "§b[LUMI]§r";

world.afterEvents.worldLoad.subscribe(() => {
  world.sendMessage(
    `${LUMI_PREFIX} §fCore loaded. §7Local foundation is ready.`
  );
});
