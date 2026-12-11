
import type {
  DialogFormDefinition,
  DialogFormResponse,
  DialogPresenter
} from "./interface-renderer.js";

export interface MinecraftActionFormResponse {
  canceled: boolean;
  selection?: number;
}

export interface MinecraftActionForm {
  title(value: string): MinecraftActionForm;
  body(value: string): MinecraftActionForm;
  button(value: string): MinecraftActionForm;

  show(
    player: unknown
  ): Promise<MinecraftActionFormResponse>;
}

export interface MinecraftUIFactory {
  createActionForm(): MinecraftActionForm;
}

export class MinecraftUIDialogAdapter
  implements DialogPresenter {
  private readonly factory: MinecraftUIFactory;

  constructor(factory: MinecraftUIFactory) {
    this.factory = factory;
  }

  async show(
    player: unknown,
    definition: DialogFormDefinition
  ): Promise<DialogFormResponse> {
    this.validateDefinition(definition);

    const form = this.factory
      .createActionForm()
      .title(definition.title)
      .body(definition.body);

    for (const button of definition.buttons) {
      form.button(button);
    }

    const response = await form.show(player);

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

  private validateDefinition(
    definition: DialogFormDefinition
  ): void {
    if (
      !definition ||
      typeof definition.title !== "string" ||
      typeof definition.body !== "string" ||
      !Array.isArray(definition.buttons) ||
      definition.buttons.length === 0
    ) {
      throw new Error(
        "Invalid Minecraft dialog definition."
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
