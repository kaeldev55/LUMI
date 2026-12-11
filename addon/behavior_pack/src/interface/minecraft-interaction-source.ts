
import type {
  PlayerInteractionListener,
  PlayerInteractionSource
} from "./interface-runtime.js";

export interface ScriptEventLike {
  id: string;
  sourceEntity?: {
    typeId: string;
  };
}

export type ScriptEventCallback = (
  event: ScriptEventLike
) => void;

export interface ScriptEventSignalLike {
  subscribe(
    callback: ScriptEventCallback
  ): ScriptEventCallback;

  unsubscribe(
    callback: ScriptEventCallback
  ): void;
}

export class MinecraftPlayerInteractionSource
  implements PlayerInteractionSource {
  private readonly signal: ScriptEventSignalLike;
  private readonly commandId: string;

  constructor(
    signal: ScriptEventSignalLike,
    commandId = "lumi:open"
  ) {
    this.signal = signal;
    this.commandId = commandId.trim().toLowerCase();
  }

  subscribe(
    listener: PlayerInteractionListener
  ): () => void {
    const callback: ScriptEventCallback = event => {
      if (
        event.id.trim().toLowerCase() !==
        this.commandId
      ) {
        return;
      }

      const entity = event.sourceEntity;

      if (
        !entity ||
        entity.typeId !== "minecraft:player"
      ) {
        return;
      }

      listener(entity);
    };

    const registeredCallback =
      this.signal.subscribe(callback);

    return () => {
      this.signal.unsubscribe(registeredCallback);
    };
  }
}
