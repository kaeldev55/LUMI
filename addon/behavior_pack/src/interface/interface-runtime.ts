
import {
  InterfaceRenderer
} from "./interface-renderer.js";

import type {
  InterfaceRenderResult
} from "./interface-renderer.js";

export type InterfaceRuntimeState =
  | "idle"
  | "running"
  | "stopped";

export type PlayerInteractionListener = (
  player: unknown
) => void;

export interface PlayerInteractionSource {
  subscribe(
    listener: PlayerInteractionListener
  ): () => void;
}

export interface InterfaceRuntimeSnapshot {
  state: InterfaceRuntimeState;
  activeInteractions: number;
  totalInteractions: number;
  completedInteractions: number;
  failedInteractions: number;
}

export class InterfaceRuntime {
  private readonly renderer: InterfaceRenderer;
  private readonly source: PlayerInteractionSource;

  private state: InterfaceRuntimeState = "idle";
  private unsubscribe?: () => void;

  private readonly activePlayers = new Set<unknown>();

  private totalInteractions = 0;
  private completedInteractions = 0;
  private failedInteractions = 0;

  constructor(
    renderer: InterfaceRenderer,
    source: PlayerInteractionSource
  ) {
    this.renderer = renderer;
    this.source = source;
  }

  start(): boolean {
    if (this.state !== "idle") {
      return false;
    }

    // Mark running before subscribing so synchronous events
    // emitted during subscription are not silently discarded.
    this.state = "running";

    try {
      const unsubscribe = this.source.subscribe(
        player => {
          void this.handleInteraction(player);
        }
      );

      if (typeof unsubscribe !== "function") {
        throw new Error(
          "Interaction source must return an unsubscribe function."
        );
      }

      this.unsubscribe = unsubscribe;

      return true;
    } catch {
      this.state = "idle";
      this.unsubscribe = undefined;

      return false;
    }
  }

  stop(): boolean {
    if (this.state !== "running") {
      return false;
    }

    this.state = "stopped";

    const unsubscribe = this.unsubscribe;
    this.unsubscribe = undefined;

    try {
      unsubscribe?.();
    } catch {
      // Runtime shutdown must remain safe.
    }

    return true;
  }

  async handleInteraction(
    player: unknown
  ): Promise<InterfaceRenderResult | undefined> {
    if (this.state !== "running") {
      return undefined;
    }

    if (
      typeof player !== "object" ||
      player === null ||
      this.activePlayers.has(player)
    ) {
      return undefined;
    }

    this.activePlayers.add(player);
    this.totalInteractions++;

    try {
      const result = await this.renderer.render(player);

      if (result.status === "failed") {
        this.failedInteractions++;
      } else {
        this.completedInteractions++;
      }

      return result;
    } catch {
      this.failedInteractions++;

      return undefined;
    } finally {
      this.activePlayers.delete(player);
    }
  }

  getSnapshot(): InterfaceRuntimeSnapshot {
    return {
      state: this.state,
      activeInteractions: this.activePlayers.size,
      totalInteractions: this.totalInteractions,
      completedInteractions: this.completedInteractions,
      failedInteractions: this.failedInteractions
    };
  }
}
