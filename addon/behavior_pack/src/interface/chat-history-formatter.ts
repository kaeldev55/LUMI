
export interface ChatHistoryEntry {
  role: string;
  text: string;
}

export interface ChatHistoryFormatOptions {
  maxVisibleMessages?: number;
  maxMessageLength?: number;
}

const DEFAULT_VISIBLE_MESSAGES = 6;
const DEFAULT_MESSAGE_LENGTH = 180;

const CHAT_COMMANDS = [
  "/help  - Show chat commands",
  "/clear - Clear conversation history",
  "/back  - Return to the main menu"
];

export function formatChatHistory(
  messages: ReadonlyArray<ChatHistoryEntry>,
  options: ChatHistoryFormatOptions = {}
): string {
  const maxVisible =
    options.maxVisibleMessages ?? DEFAULT_VISIBLE_MESSAGES;

  const maxLength =
    options.maxMessageLength ?? DEFAULT_MESSAGE_LENGTH;

  if (
    !Number.isInteger(maxVisible) ||
    maxVisible < 1
  ) {
    throw new Error("Invalid visible message limit.");
  }

  if (
    !Number.isInteger(maxLength) ||
    maxLength < 1
  ) {
    throw new Error("Invalid message length limit.");
  }

  if (messages.length === 0) {
    return [
      "LUMI LOCAL CHAT",
      "",
      "Local Mode is active.",
      "Send a message to begin.",
      "",
      "CHAT COMMANDS",
      ...CHAT_COMMANDS
    ].join("\n");
  }

  const hiddenCount = Math.max(
    0,
    messages.length - maxVisible
  );

  const visibleMessages = messages.slice(-maxVisible);

  const lines = [
    "CONVERSATION",
    `Messages: ${messages.length}`,
    ""
  ];

  if (hiddenCount > 0) {
    lines.push(
      `${hiddenCount} earlier message(s) hidden.`,
      ""
    );
  }

  for (const message of visibleMessages) {
    const role = message.role.toUpperCase();

    const normalized = message.text.replace(/\s+/g, " ");

    const truncated = normalized.length > maxLength;

    const preview = truncated
      ? `${normalized.slice(0, maxLength)}... [truncated]`
      : normalized;

    lines.push(`${role}:`, preview, "");
  }

  lines.push(
    "MODE: LOCAL",
    "",
    "COMMANDS: /help | /clear | /back"
  );

  return lines.join("\n");
}
