
import type {
  Player
} from "@minecraft/server";

import type {
  DialogFormDefinition,
  DialogFormResponse,
  DialogPresenter
} from "./interface-renderer.js";

export interface MinecraftActionFormResponse {
  canceled: boolean;
  selection?: number;
}

export interface MinecraftModalFormResponse {
  canceled: boolean;
  formValues?: Array<
    boolean | number | string | undefined
  >;
}

export interface MinecraftActionForm {
  title(value: string): MinecraftActionForm;
  body(value: string): MinecraftActionForm;
  button(value: string): MinecraftActionForm;

  show(
    player: Player
  ): Promise<MinecraftActionFormResponse>;
}

export interface MinecraftModalForm {
  title(value: string): MinecraftModalForm;
  label(value: string): MinecraftModalForm;

  textField(
    label: string,
    placeholder: string
  ): MinecraftModalForm;

  submitButton(value: string): MinecraftModalForm;

  show(
    player: Player
  ): Promise<MinecraftModalFormResponse>;
}

export interface MinecraftUIFactory {
  createActionForm(): MinecraftActionForm;
  createModalForm?(): MinecraftModalForm;
}

export class MinecraftUIDialogAdapter
  implements DialogPresenter {
  private readonly factory: MinecraftUIFactory;

  constructor(factory: MinecraftUIFactory) {
    if (
      !factory ||
      typeof factory.createActionForm !== "function"
    ) {
      throw new Error(
        "Minecraft action form factory is required."
      );
    }

    if (
      factory.createModalForm !== undefined &&
      typeof factory.createModalForm !== "function"
    ) {
      throw new Error(
        "Minecraft modal form factory must be a function."
      );
    }

    this.factory = factory;
  }

  async show(
    player: unknown,
    definition: DialogFormDefinition
  ): Promise<DialogFormResponse> {
    this.validateDefinition(definition);

    if (
      typeof player !== "object" ||
      player === null
    ) {
      throw new Error("Invalid Minecraft player.");
    }

    if (definition.textInput) {
      return this.showTextInput(
        player as Player,
        definition
      );
    }

    return this.showActionForm(
      player as Player,
      definition
    );
  }

  private async showActionForm(
    player: Player,
    definition: DialogFormDefinition
  ): Promise<DialogFormResponse> {
    const form = this.factory
      .createActionForm()
      .title(definition.title)
      .body(definition.body);

    for (const button of definition.buttons) {
      form.button(button);
    }

    const response = await form.show(player);

    if (
      !response ||
      typeof response.canceled !== "boolean"
    ) {
      throw new Error(
        "Minecraft returned an invalid action form response."
      );
    }

    if (response.canceled) {
      return {
        canceled: true
      };
    }

    const selection = response.selection;

    if (
      selection === undefined ||
      !Number.isInteger(selection) ||
      selection < 0 ||
      selection >= definition.buttons.length
    ) {
      throw new Error(
        "Minecraft UI returned an invalid selection."
      );
    }

    return {
      canceled: false,
      selection
    };
  }

  private async showTextInput(
    player: Player,
    definition: DialogFormDefinition
  ): Promise<DialogFormResponse> {
    const input = definition.textInput;

    if (!input || !this.factory.createModalForm) {
      throw new Error(
        "Minecraft modal form factory is unavailable."
      );
    }

    const response = await this.factory
      .createModalForm()
      .title(definition.title)
      .label(definition.body)
      .textField(
        input.label,
        input.placeholder
      )
      .submitButton(input.submitLabel)
      .show(player);

    if (
      !response ||
      typeof response.canceled !== "boolean"
    ) {
      throw new Error(
        "Minecraft returned an invalid modal form response."
      );
    }

    if (response.canceled) {
      return {
        canceled: true
      };
    }

    if (!Array.isArray(response.formValues)) {
      throw new Error(
        "Minecraft returned invalid modal form values."
      );
    }

    const value = response.formValues[0];

    return {
      canceled: false,
      submitted: true,
      textValue: typeof value === "string"
        ? value
        : ""
    };
  }

  private validateDefinition(
    definition: DialogFormDefinition
  ): void {
    if (
      !definition ||
      typeof definition.title !== "string" ||
      typeof definition.body !== "string" ||
      !Array.isArray(definition.buttons)
    ) {
      throw new Error(
        "Invalid Minecraft dialog definition."
      );
    }

    if (definition.textInput) {
      const input = definition.textInput;

      if (
        typeof input.label !== "string" ||
        input.label.trim().length === 0 ||
        typeof input.placeholder !== "string" ||
        typeof input.submitLabel !== "string" ||
        input.submitLabel.trim().length === 0
      ) {
        throw new Error(
          "Invalid Minecraft text input definition."
        );
      }

      return;
    }

    if (definition.buttons.length === 0) {
      throw new Error(
        "Action forms must contain at least one button."
      );
    }

    if (
      definition.buttons.some(
        button =>
          typeof button !== "string" ||
          button.trim().length === 0
      )
    ) {
      throw new Error(
        "Dialog buttons must contain non-empty strings."
      );
    }
  }
}
