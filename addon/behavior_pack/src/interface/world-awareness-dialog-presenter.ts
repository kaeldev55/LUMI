
import type {
  DialogFormDefinition,
  DialogFormResponse,
  DialogPresenter
} from "./interface-renderer.js";

import type {
  WorldAwarenessProvider
} from "../world/world-awareness-provider.js";

import {
  formatWorldAwarenessContext
} from "../world/world-context-formatter.js";

export class WorldAwarenessDialogPresenter
  implements DialogPresenter {
  private readonly presenter: DialogPresenter;
  private readonly awareness: WorldAwarenessProvider;

  constructor(
    presenter: DialogPresenter,
    awareness: WorldAwarenessProvider
  ) {
    if (
      !presenter ||
      typeof presenter.show !== "function"
    ) {
      throw new Error("Invalid dialog presenter.");
    }

    if (
      !awareness ||
      typeof awareness.read !== "function"
    ) {
      throw new Error("Invalid world awareness provider.");
    }

    this.presenter = presenter;
    this.awareness = awareness;
  }

  async show(
    player: unknown,
    definition: DialogFormDefinition
  ): Promise<DialogFormResponse> {
    if (definition.title !== "LUMI | World") {
      return this.presenter.show(player, definition);
    }

    const awarenessResult = this.awareness.read();
    const formatted = formatWorldAwarenessContext(
      awarenessResult
    );

    const enrichedDefinition: DialogFormDefinition = {
      ...definition,
      body: [
        definition.body,
        "",
        "WORLD AWARENESS",
        formatted.text
      ].join("\n")
    };

    return this.presenter.show(
      player,
      enrichedDefinition
    );
  }
  }
