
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
  ): void;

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
    if (
      !signal ||
      typeof signal.subscribe !== "function" ||
      typeof signal.unsubscribe !== "function"
    ) {
      throw new Error("Invalid script event signal.");
    }

    if (
      typeof commandId !== "string" ||
      commandId.trim().length === 0
    ) {
      throw new Error("Invalid script event command ID.");
    }

    this.signal = signal;
    this.commandId = commandId.trim().toLowerCase();
  }

  subscribe(
    listener: PlayerInteractionListener
  ): () => void {
    if (typeof listener !== "function") {
      throw new Error("Interaction listener must be a function.");
    }

    const callback: ScriptEventCallback = event => {
      if (
        !event ||
        typeof event.id !== "string" ||
        event.id.trim().toLowerCase() !== this.commandId
      ) {
        return;
      }

      const entity = event.sourceEntity;

      if (
        !entity ||
        typeof entity !== "object" ||
        entity.typeId !== "minecraft:player"
      ) {
        return;
      }

      listener(entity);
    };

    this.signal.subscribe(callback);

    let subscribed = true;

    return () => {
      if (!subscribed) {
        return;
      }

      subscribed = false;
      this.signal.unsubscribe(callback);
    };
  }
}
