
import type {
  PlayerInteractionListener,
  PlayerInteractionSource
} from "./interface-runtime.js";

export interface ChatSendBeforeEventLike {
  message: string;
  sender: unknown;
  cancel: boolean;
}

export type ChatSendBeforeCallback = (
  event: ChatSendBeforeEventLike
) => void;

export interface ChatSendBeforeSignalLike {
  subscribe(
    callback: ChatSendBeforeCallback
  ): ChatSendBeforeCallback;

  unsubscribe(
    callback: ChatSendBeforeCallback
  ): void;
}

export interface MinecraftSchedulerLike {
  run(callback: () => void): unknown;
}

export class MinecraftPlayerInteractionSource
  implements PlayerInteractionSource {
  private readonly signal: ChatSendBeforeSignalLike;
  private readonly scheduler: MinecraftSchedulerLike;
  private readonly command: string;

  constructor(
    signal: ChatSendBeforeSignalLike,
    scheduler: MinecraftSchedulerLike,
    command = "!lumi"
  ) {
    this.signal = signal;
    this.scheduler = scheduler;
    this.command = command.trim().toLowerCase();
  }

  subscribe(
    listener: PlayerInteractionListener
  ): () => void {
    const callback: ChatSendBeforeCallback = event => {
      const message = event.message
        .trim()
        .toLowerCase();

      if (message !== this.command) {
        return;
      }

      event.cancel = true;

      this.scheduler.run(() => {
        listener(event.sender);
      });
    };

    const registeredCallback =
      this.signal.subscribe(callback);

    return () => {
      this.signal.unsubscribe(
        registeredCallback
      );
    };
  }
  }
