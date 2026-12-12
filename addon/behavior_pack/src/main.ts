
import {
  world,
  system
} from "@minecraft/server";

import {
  ActionFormData,
  ModalFormData
} from "@minecraft/server-ui";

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

import {
  InterfaceController
} from "./interface/interface-controller.js";

import {
  InterfaceRenderer
} from "./interface/interface-renderer.js";

import {
  InterfaceRuntime
} from "./interface/interface-runtime.js";

import {
  MinecraftUIDialogAdapter
} from "./interface/minecraft-ui-adapter.js";

import {
  MinecraftPlayerInteractionSource
} from "./interface/minecraft-interaction-source.js";

import {
  WorldAwarenessDialogPresenter
} from "./interface/world-awareness-dialog-presenter.js";

import {
  WorldEnvironmentSessionRuntime
} from "./world/world-environment-session-runtime.js";

import {
  WorldAwarenessProvider
} from "./world/world-awareness-provider.js";

import type {
  MinecraftUIFactory,
  MinecraftActionForm,
  MinecraftModalForm
} from "./interface/minecraft-ui-adapter.js";

const LUMI_PREFIX = "§b[LUMI]§r";

const lumi = new LumiCore();
const bootstrap = new BootstrapStateManager();

const capabilityDetector =
  new RuntimeCapabilityDetector(lumiCapabilities);

const interfaceController = new InterfaceController();

const worldEnvironmentRuntime =
  new WorldEnvironmentSessionRuntime();

const worldAwarenessProvider =
  new WorldAwarenessProvider(worldEnvironmentRuntime);

const minecraftUIFactory: MinecraftUIFactory = {
  createActionForm: () =>
    new ActionFormData() as unknown as MinecraftActionForm,

  createModalForm: () =>
    new ModalFormData() as unknown as MinecraftModalForm
};

const dialogAdapter = new MinecraftUIDialogAdapter(
  minecraftUIFactory
);

const worldAwarenessPresenter =
  new WorldAwarenessDialogPresenter(
    dialogAdapter,
    worldAwarenessProvider
  );

const interfaceRenderer = new InterfaceRenderer(
  interfaceController,
  worldAwarenessPresenter
);

const interactionSource =
  new MinecraftPlayerInteractionSource(
    system.afterEvents.scriptEventReceive
  );

const interfaceRuntime = new InterfaceRuntime(
  interfaceRenderer,
  interactionSource
);

function safeLogError(
  message: string,
  error: unknown
): void {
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
    safeLogError(
      "Unable to send world message.",
      error
    );
  }
}

function resolveWorldEnvironmentPlayer(
  event?: unknown
): unknown {
  if (
    typeof event === "object" &&
    event !== null &&
    "player" in event &&
    event.player
  ) {
    return event.player;
  }

  try {
    const worldApi = world as unknown as {
      getAllPlayers?: () => unknown[];
    };

    if (
      typeof worldApi.getAllPlayers !== "function"
    ) {
      return undefined;
    }

    const players = worldApi.getAllPlayers.call(world);

    if (
      !Array.isArray(players) ||
      players.length === 0
    ) {
      return undefined;
    }

    return players[0];
  } catch (error) {
    safeLogError(
      "Unable to resolve an existing world player.",
      error
    );

    return undefined;
  }
}

function initializeWorldEnvironmentRuntime(): boolean {
  try {
    const worldApi = world as unknown as {
      afterEvents?: {
        playerSpawn?: unknown;
      };
      getTimeOfDay?: () => number;
      getDay?: () => number;
    };

    const clockSource = {
      getTimeOfDay: (): number => {
        if (typeof worldApi.getTimeOfDay !== "function") {
          throw new Error("World time API unavailable.");
        }

        return worldApi.getTimeOfDay.call(world);
      },

      getDay: (): number => {
        if (typeof worldApi.getDay !== "function") {
          throw new Error("World day API unavailable.");
        }

        return worldApi.getDay.call(world);
      }
    };

    const started = worldEnvironmentRuntime.start(
      worldApi.afterEvents?.playerSpawn,
      clockSource,
      (event?: unknown): unknown => {
        return resolveWorldEnvironmentPlayer(event);
      }
    );

    if (started) {
      lumiLogger.info(
        "world",
        "World environment session runtime subscribed to player spawn."
      );
    } else {
      lumiLogger.warn(
        "world",
        "World environment session runtime could not subscribe to player spawn."
      );
    }

    return started;
  } catch (error) {
    safeLogError(
      "World environment runtime initialization failed.",
      error
    );

    return false;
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

    registerCoreModules(
      lumi,
      worldAwarenessProvider
    );

    initializeWorldEnvironmentRuntime();

    const coreState = lumi.start();

    if (coreState === "failed") {
      throw new Error(
        "LUMI Core startup failed."
      );
    }

    const interfaceStarted = interfaceRuntime.start();

    if (!interfaceStarted) {
      safeLogError(
        "LUMI interface interaction source failed to start.",
        new Error(
          "Interface runtime start returned false."
        )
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
      `${LUMI_PREFIX} §aCore initialized. Use §e/scriptevent lumi:open §ato open the assistant.`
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
