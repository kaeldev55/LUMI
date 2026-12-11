
export type ChatInputCommand =
  | "help"
  | "clear"
  | "back"
  | "unknown";

export type ChatInputValidationResult =
  | {
      kind: "empty";
    }
  | {
      kind: "invalid-type";
    }
  | {
      kind: "too-long";
      actualLength: number;
      maxLength: number;
    }
  | {
      kind: "command";
      command: ChatInputCommand;
    }
  | {
      kind: "message";
      text: string;
    };

export function validateChatInput(
  input: unknown,
  maxLength: number = 2000
): ChatInputValidationResult {
  if (
    !Number.isInteger(maxLength) ||
    maxLength < 1
  ) {
    throw new Error("Invalid chat input length limit.");
  }

  if (typeof input !== "string") {
    return {
      kind: "invalid-type"
    };
  }

  const text = input.trim();

  if (text.length === 0) {
    return {
      kind: "empty"
    };
  }

  if (text.length > maxLength) {
    return {
      kind: "too-long",
      actualLength: text.length,
      maxLength
    };
  }

  if (text.startsWith("/")) {
    const normalized = text.toLowerCase();

    switch (normalized) {
      case "/help":
        return {
          kind: "command",
          command: "help"
        };

      case "/clear":
        return {
          kind: "command",
          command: "clear"
        };

      case "/back":
      case "/home":
        return {
          kind: "command",
          command: "back"
        };

      default:
        return {
          kind: "command",
          command: "unknown"
        };
    }
  }

  return {
    kind: "message",
    text
  };
}
