
import {
  InterfaceController
} from "./interface-controller.js";

import type {
  InterfaceScreen
} from "./ui-types.js";

export interface DialogFormDefinition {
  title: string;
  body: string;
  buttons: string[];
}

export interface DialogFormResponse {
  canceled: boolean;
  selection?: number;
}

export interface DialogPresenter {
  show(
    player: unknown,
    definition: DialogFormDefinition
  ): Promise<DialogFormResponse>;
}

export type InterfaceRenderStatus =
  | "closed"
  | "cancelled"
  | "transition-limit"
  | "failed";

export interface InterfaceRenderResult {
  status: InterfaceRenderStatus;
  finalScreen: InterfaceScreen;
  transitions: number;
  error?: string;
}

const MAX_TRANSITIONS = 12;
const MAX_CHAT_PREVIEW = 6;
const MAX_MESSAGE_PREVIEW_LENGTH = 180;

export class InterfaceRenderer {
  private readonly controller: InterfaceController;
  private readonly presenter: DialogPresenter;

  constructor(
    controller: InterfaceController,
    presenter: DialogPresenter
  ) {
    this.controller = controller;
    this.presenter = presenter;
  }

  async render(
    player: unknown
  ): Promise<InterfaceRenderResult> {
    let transitions = 0;

    try {
      if (!this.controller.getViewModel().snapshot.isOpen) {
        this.controller.open("home");
      }

      while (transitions < MAX_TRANSITIONS) {
        const view = this.controller.getViewModel();

        const definition = this.createDefinition(
          view.snapshot.activeScreen,
          view.messages
        );

        const response = await this.presenter.show(
          player,
          definition
        );

        if (response.canceled) {
          this.controller.close();

          return {
            status: "cancelled",
            finalScreen: view.snapshot.activeScreen,
            transitions
          };
        }

        const action = this.resolveAction(
          view.snapshot.activeScreen,
          response.selection
        );

        if (!action) {
          return {
            status: "failed",
            finalScreen: view.snapshot.activeScreen,
            transitions,
            error: "Invalid dialog selection."
          };
        }

        if (action === "close") {
          this.controller.close();

          return {
            status: "closed",
            finalScreen: view.snapshot.activeScreen,
            transitions: transitions + 1
          };
        }

        this.controller.navigate(action);
        transitions++;
      }

      return {
        status: "transition-limit",
        finalScreen: this.controller
          .getViewModel()
          .snapshot.activeScreen,
        transitions
      };
    } catch (error) {
      return {
        status: "failed",
        finalScreen: this.controller
          .getViewModel()
          .snapshot.activeScreen,
        transitions,
        error: error instanceof Error
          ? error.message
          : "Unknown rendering error."
      };
    }
  }

  private createDefinition(
    screen: InterfaceScreen,
    messages: ReadonlyArray<{
      role: string;
      text: string;
    }>
  ): DialogFormDefinition {
    switch (screen) {
      case "home":
        return {
          title: "LUMI",
          body: "Your Minecraft assistant.\n\nChoose a section to continue.",
          buttons: [
            "Chat",
            "World",
            "Settings",
            "Close"
          ]
        };

      case "chat":
        return {
          title: "LUMI | Chat",
          body: this.createChatPreview(messages),
          buttons: [
            "Back to Home"
          ]
        };

      case "world":
        return {
          title: "LUMI | World",
          body:
            "World information will appear here when the corresponding runtime data source is connected.\n\nLive world data is not available through this renderer yet.",
          buttons: [
            "Back to Home"
          ]
        };

      case "settings":
        return {
          title: "LUMI | Settings",
          body:
            "Interface settings foundation is ready.\n\nVisual preferences will be connected in a later stage.",
          buttons: [
            "Back to Home"
          ]
        };
    }
  }

  private createChatPreview(
    messages: ReadonlyArray<{
      role: string;
      text: string;
    }>
  ): string {
    if (messages.length === 0) {
      return "No messages yet.\n\nChat input will be connected in a later stage.";
    }

    const recentMessages = messages.slice(
      -MAX_CHAT_PREVIEW
    );

    return recentMessages
      .map(message => {
        const role = message.role.toUpperCase();

        const text = message.text
          .replace(/\s+/g, " ")
          .slice(0, MAX_MESSAGE_PREVIEW_LENGTH);

        return `${role}: ${text}`;
      })
      .join("\n\n");
  }

  private resolveAction(
    screen: InterfaceScreen,
    selection: number | undefined
  ): InterfaceScreen | "close" | undefined {
    if (
      selection === undefined ||
      !Number.isInteger(selection)
    ) {
      return undefined;
    }

    if (screen === "home") {
      const actions: Array<
        InterfaceScreen | "close"
      > = [
        "chat",
        "world",
        "settings",
        "close"
      ];

      return actions[selection];
    }

    if (selection === 0) {
      return "home";
    }

    return undefined;
  }
    }
