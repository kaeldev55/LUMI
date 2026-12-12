import {
  InterfaceController
} from "./interface-controller.js";

import {
  LocalChatResponder
} from "./local-chat-responder.js";

import {
  formatChatHistory
} from "./chat-history-formatter.js";

import {
  validateChatInput
} from "./chat-input-validator.js";

import {
  readPlayerVitals
} from "./player-vitals-reader.js";

import {
  readPlayerInventory
} from "./player-inventory-reader.js";

import type {
  InterfaceScreen
} from "./ui-types.js";

import {
  INTERFACE_LIMITS
} from "./ui-types.js";

export interface DialogTextInput {
  label: string;
  placeholder: string;
  submitLabel: string;
}

export interface DialogFormDefinition {
  title: string;
  body: string;
  buttons: string[];
  textInput?: DialogTextInput;
}

export interface DialogFormResponse {
  canceled: boolean;
  selection?: number;
  submitted?: boolean;
  textValue?: string;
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

interface RuntimePlayerData {
  name?: unknown;
  location?: {
    x?: unknown;
    y?: unknown;
    z?: unknown;
  };
  dimension?: {
    id?: unknown;
  };
}

type RenderAction =
  | InterfaceScreen
  | "close"
  | "toggle-notifications"
  | "toggle-confirmations"
  | "reset-settings";

const MAX_TRANSITIONS = 12;
const MAX_CHAT_PREVIEW = 6;
const MAX_MESSAGE_PREVIEW_LENGTH = 180;
const MAX_INVENTORY_PREVIEW = 8;

const CHAT_HELP_TEXT = [
  "LUMI CHAT HELP",
  "",
  "You can send normal messages to LUMI.",
  "",
  "AVAILABLE COMMANDS",
  "/help  - Show this help",
  "/clear - Clear conversation history",
  "/back  - Return to the main menu",
  "",
  "CURRENT MODE",
  "Local Mode uses predefined local responses.",
  "Cloud AI is not connected yet."
].join("\n");

export class InterfaceRenderer {
  private readonly controller: InterfaceController;
  private readonly presenter: DialogPresenter;
  private readonly localResponder: LocalChatResponder;

  constructor(
    controller: InterfaceController,
    presenter: DialogPresenter,
    localResponder: LocalChatResponder = new LocalChatResponder()
  ) {
    this.controller = controller;
    this.presenter = presenter;
    this.localResponder = localResponder;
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
          view.messages,
          player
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

        if (
          view.snapshot.activeScreen === "chat" &&
          response.submitted === true
        ) {
          const validation = validateChatInput(
            response.textValue,
            INTERFACE_LIMITS.composerLength
          );

          if (validation.kind === "empty") {
            transitions++;
            continue;
          }

          if (validation.kind === "invalid-type") {
            this.controller.addSystemMessage(
              "Invalid message input. Please enter text and try again."
            );

            transitions++;
            continue;
          }

          if (validation.kind === "too-long") {
            this.controller.addSystemMessage(
              `Message is too long (${validation.actualLength}/${validation.maxLength} characters).`
            );

            transitions++;
            continue;
          }

          if (validation.kind === "command") {
            if (validation.command === "help") {
              this.controller.addAssistantMessage(
                CHAT_HELP_TEXT
              );
            } else if (validation.command === "clear") {
              this.controller.clearChat();

              this.controller.addSystemMessage(
                "Chat history cleared."
              );
            } else if (validation.command === "back") {
              this.controller.navigate("home");
            } else {
              this.controller.addSystemMessage(
                "Unknown chat command. Type /help to see available commands."
              );
            }

            transitions++;
            continue;
          }

          this.controller.setComposerText(validation.text);

          const userMessage =
            this.controller.sendMessage();

          const localResponse =
            this.localResponder.respond(userMessage.text);

          this.controller.addAssistantMessage(
            localResponse.text
          );

          transitions++;
          continue;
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

        if (action === "toggle-notifications") {
          const current =
            view.snapshot.preferences.systemNotifications;

          this.controller.setSystemNotifications(!current);
        } else if (action === "toggle-confirmations") {
          const current =
            view.snapshot.preferences.actionConfirmations;

          this.controller.setActionConfirmations(!current);
        } else if (action === "reset-settings") {
          this.controller.resetSettings();
        } else {
          this.controller.navigate(action);
        }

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
    }>,
    player: unknown
  ): DialogFormDefinition {
    switch (screen) {
      case "home":
        return {
          title: "LUMI",
          body:
            "Your Minecraft assistant.\n\nChoose a section to continue.",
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
          buttons: [],
          textInput: {
            label: "Message",
            placeholder: "Message or type /help...",
            submitLabel: "Send"
          }
        };

      case "world":
        return {
          title: "LUMI | World",
          body: this.createWorldPreview(player),
          buttons: [
            "Back to Home"
          ]
        };

      case "settings": {
        const preferences =
          this.controller.getViewModel().snapshot.preferences;

        return {
          title: "LUMI | Settings",
          body: [
            "SESSION SETTINGS",
            "",
            `System notifications: ${
              preferences.systemNotifications ? "ON" : "OFF"
            }`,
            `Action confirmations: ${
              preferences.actionConfirmations ? "ON" : "OFF"
            }`,
            "",
            "Changes apply to this session only."
          ].join("\n"),
          buttons: [
            `Toggle system notifications (${preferences.systemNotifications ? "ON" : "OFF"})`,
            `Toggle action confirmations (${preferences.actionConfirmations ? "ON" : "OFF"})`,
            "Reset settings",
            "Back to Home"
          ]
        };
      }
    }
  }

  private createWorldPreview(
    player: unknown
  ): string {
    if (
      typeof player !== "object" ||
      player === null
    ) {
      return [
        "PLAYER DATA",
        "Status: Unavailable",
        "",
        "Minecraft did not provide player data to LUMI.",
        "",
        "VITALS",
        "Health: Unavailable",
        "Hunger: Unavailable",
        "",
        "INVENTORY",
        "Status: Unavailable"
      ].join("\n");
    }

    const data = player as RuntimePlayerData;
    const vitals = readPlayerVitals(player);
    const inventory = readPlayerInventory(player);

    const name =
      typeof data.name === "string" &&
      data.name.trim().length > 0
        ? data.name
        : "Unknown";

    const location = data.location;
    const dimensionId = data.dimension?.id;

    const x =
      typeof location?.x === "number" &&
      Number.isFinite(location.x)
        ? location.x
        : undefined;

    const y =
      typeof location?.y === "number" &&
      Number.isFinite(location.y)
        ? location.y
        : undefined;

    const z =
      typeof location?.z === "number" &&
      Number.isFinite(location.z)
        ? location.z
        : undefined;

    const validPosition =
      x !== undefined &&
      y !== undefined &&
      z !== undefined;

    const validDimension =
      typeof dimensionId === "string" &&
      dimensionId.trim().length > 0;

    const lines = [
      "PLAYER DATA",
      `Gamertag: ${name}`,
      ""
    ];

    if (validPosition) {
      lines.push(
        "POSITION",
        `X: ${x.toFixed(2)}`,
        `Y: ${y.toFixed(2)}`,
        `Z: ${z.toFixed(2)}`,
        ""
      );
    } else {
      lines.push(
        "POSITION",
        "Coordinates: Unavailable",
        ""
      );
    }

    lines.push(
      "WORLD",
      `Dimension: ${
        validDimension
          ? dimensionId
          : "Unavailable"
      }`,
      "",
      "VITALS",
      `Health: ${
        vitals.healthAvailable
          ? vitals.health
          : "Unavailable"
      }`,
      `Hunger: ${
        vitals.hungerAvailable
          ? vitals.hunger
          : "Unavailable"
      }`,
      `Vitals status: ${
        vitals.healthAvailable && vitals.hungerAvailable
          ? "Live data received"
          : "Partially available"
      }`,
      ""
    );

    lines.push(
      ...this.createInventoryPreview(inventory)
    );

    lines.push(
      "",
      `Data status: ${
        validPosition && validDimension
          ? "Live data received"
          : "Partially available"
      }`
    );

    return lines.join("\n");
  }

  private createInventoryPreview(
    inventory: ReturnType<typeof readPlayerInventory>
  ): string[] {
    if (!inventory.available) {
      return [
        "INVENTORY",
        "Status: Unavailable"
      ];
    }

    const lines = [
      "INVENTORY",
      `Occupied slots: ${inventory.occupiedSlots}/${inventory.totalSlots}`,
      `Empty slots: ${inventory.emptySlots}`,
      `Inventory status: ${
        inventory.partial
          ? "Partially available"
          : "Available"
      }`
    ];

    if (inventory.items.length === 0) {
      lines.push("Items: Empty");
      return lines;
    }

    lines.push("ITEMS");

    const visibleItems = inventory.items.slice(
      0,
      MAX_INVENTORY_PREVIEW
    );

    for (const item of visibleItems) {
      lines.push(
        `Slot ${item.slot}: ${item.typeId} x${item.amount}`
      );
    }

    const hiddenItems =
      inventory.items.length - visibleItems.length;

    if (hiddenItems > 0) {
      lines.push(
        `And ${hiddenItems} more item stacks.`
      );
    }

    if (inventory.truncated) {
      lines.push(
        "Inventory scan reached its safety limit."
      );
    }

    return lines;
  }

  private createChatPreview(
    messages: ReadonlyArray<{
      role: string;
      text: string;
    }>
  ): string {
    return formatChatHistory(messages, {
      maxVisibleMessages: MAX_CHAT_PREVIEW,
      maxMessageLength: MAX_MESSAGE_PREVIEW_LENGTH
    });
  }

  private resolveAction(
    screen: InterfaceScreen,
    selection: number | undefined
  ): RenderAction | undefined {
    if (
      selection === undefined ||
      !Number.isInteger(selection)
    ) {
      return undefined;
    }

    if (screen === "home") {
      const actions: RenderAction[] = [
        "chat",
        "world",
        "settings",
        "close"
      ];

      return actions[selection];
    }

    if (screen === "settings") {
      const actions: RenderAction[] = [
        "toggle-notifications",
        "toggle-confirmations",
        "reset-settings",
        "home"
      ];

      return actions[selection];
    }

    if (selection === 0) {
      return "home";
    }

    return undefined;
  }
}
