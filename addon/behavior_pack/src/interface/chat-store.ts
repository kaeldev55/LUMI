
import {
  INTERFACE_LIMITS,
  type ChatMessage,
  type ChatMessageRole
} from "./ui-types.js";

export class ChatStore {
  private messages: ChatMessage[] = [];
  private nextId = 1;

  addMessage(
    role: ChatMessageRole,
    text: string,
    timestamp: number = Date.now()
  ): ChatMessage {
    if (
      role !== "user" &&
      role !== "assistant" &&
      role !== "system"
    ) {
      throw new Error("Invalid chat message role.");
    }

    if (
      typeof text !== "string" ||
      text.trim().length === 0
    ) {
      throw new Error("Chat message cannot be empty.");
    }

    if (text.length > INTERFACE_LIMITS.messageLength) {
      throw new Error(
        "Chat message exceeds the maximum length."
      );
    }

    if (
      !Number.isFinite(timestamp) ||
      timestamp < 0
    ) {
      throw new Error("Invalid chat message timestamp.");
    }

    const message: ChatMessage = {
      id: `message-${this.nextId++}`,
      role,
      text,
      timestamp
    };

    this.messages.push(message);

    if (
      this.messages.length >
      INTERFACE_LIMITS.conversationMessages
    ) {
      this.messages.shift();
    }

    return { ...message };
  }

  addUserMessage(text: string): ChatMessage {
    return this.addMessage("user", text);
  }

  addAssistantMessage(text: string): ChatMessage {
    return this.addMessage("assistant", text);
  }

  addSystemMessage(text: string): ChatMessage {
    return this.addMessage("system", text);
  }

  getMessages(): ChatMessage[] {
    return this.messages.map(message => ({
      ...message
    }));
  }

  getMessageCount(): number {
    return this.messages.length;
  }

  clear(): void {
    this.messages = [];
  }
}
