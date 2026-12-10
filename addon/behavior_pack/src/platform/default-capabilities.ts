import {
  CapabilityRegistry
} from "./capability-registry.js";

export function createDefaultCapabilityRegistry(): CapabilityRegistry {
  return new CapabilityRegistry([
    {
      id: "world.events",
      description: "Minecraft world lifecycle events.",
      status: "available",
      reason: "World load event is registered by the addon."
    },
    {
      id: "player.read",
      description: "Read player state and attributes.",
      status: "unverified",
      reason: "Player data integration has not been implemented."
    },
    {
      id: "world.read",
      description: "Read environment and world information.",
      status: "unverified",
      reason: "World information integration has not been implemented."
    },
    {
      id: "navigation",
      description: "Waypoint and navigation assistance.",
      status: "unverified",
      reason: "Navigation system has not been implemented."
    },
    {
      id: "cloud.transport",
      description: "Communicate with the LUMI cloud backend.",
      status: "unavailable",
      reason: "No validated Android single-player transport exists yet."
    },
    {
      id: "ui.floating-overlay",
      description: "Display a persistent floating assistant interface.",
      status: "unverified",
      reason: "Floating overlay compatibility has not been validated."
    }
  ]);
}

export const lumiCapabilities =
  createDefaultCapabilityRegistry();
