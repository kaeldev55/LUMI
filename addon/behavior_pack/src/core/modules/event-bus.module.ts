import type { LumiModule } from "../module-registry.js";
import { lumiEventBus } from "../event-bus-instance.js";

export const eventBusModule: LumiModule = {
  id: "event-bus",

  initialize(): void {
    console.info("[LUMI] Event Bus initialized.");

    lumiEventBus.emit("core:event-bus:ready", {
      initialized: true,
      timestamp: Date.now()
    });
  }
};
