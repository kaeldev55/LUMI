
import {
  InterfaceStateManager
} from "./ui-state.js";

import {
  ChatStore
} from "./chat-store.js";

import type {
  ChatMessage,
  FloatingButtonSize,
  InterfaceScreen,
  InterfaceSnapshot,
  NormalizedPosition
} from "./ui-types.js";

export interface InterfaceViewModel {
  snapshot: InterfaceSnapshot;
  messages: ChatMessage[];
  messageCount: number;
  canSendMessage: boolean;
}

export class InterfaceController {
  private readonly state: InterfaceStateManager;
  private readonly chat: ChatStore;

  constructor(
    state: InterfaceStateManager = new InterfaceStateManager(),
    chat: ChatStore = new ChatStore()
  ) {
    this.state = state;
    this.chat = chat;
  }

  open(screen: InterfaceScreen = "home"): void {
    this.state.open(screen);
  }

  close(): void {
    this.state.close();
  }

  navigate(screen: InterfaceScreen): void {
    this.state.navigate(screen);
  }

  setComposerText(value: string): void {
    this.state.setComposerText(value);
  }

  clearComposer(): void {
    this.state.clearComposer();
  }

  setFloatingButtonVisible(visible: boolean): void {
    this.state.setFloatingButtonVisible(visible);
  }

  setFloatingButtonLocked(locked: boolean): void {
    this.state.setFloatingButtonLocked(locked);
  }

  setFloatingButtonSize(size: FloatingButtonSize): void {
    this.state.setFloatingButtonSize(size);
  }

  setFloatingButtonOpacity(opacity: number): void {
    this.state.setFloatingButtonOpacity(opacity);
  }

  setFloatingButtonGlow(enabled: boolean): void {
    this.state.setFloatingButtonGlow(enabled);
  }

  setFloatingButtonPosition(position: NormalizedPosition): void {
    this.state.setFloatingButtonPosition(position);
  }

  resetFloatingButtonPosition(): void {
    this.state.resetFloatingButtonPosition();
  }

  setSystemNotifications(enabled: boolean): void {
    this.state.setSystemNotifications(enabled);
  }

  setActionConfirmations(enabled: boolean): void {
    this.state.setActionConfirmations(enabled);
  }

  resetSettings(): void {
    this.state.resetSettings();
  }

  sendMessage(): ChatMessage {
    const snapshot = this.state.getSnapshot();

    if (!snapshot.isOpen) {
      throw new Error(
        "Cannot send a message while the interface is closed."
      );
    }

    const text = snapshot.composerText.trim();

    if (text.length === 0) {
      throw new Error("Cannot send an empty message.");
    }

    const message = this.chat.addUserMessage(text);

    this.state.clearComposer();
    this.state.navigate("chat");

    return message;
  }

  addAssistantMessage(text: string): ChatMessage {
    return this.chat.addAssistantMessage(text);
  }

  addSystemMessage(text: string): ChatMessage {
    return this.chat.addSystemMessage(text);
  }

  clearChat(): void {
    this.chat.clear();
  }

  getMessages(): ChatMessage[] {
    return this.chat.getMessages();
  }

  getViewModel(): InterfaceViewModel {
    const snapshot = this.state.getSnapshot();
    const messages = this.chat.getMessages();

    return {
      snapshot,
      messages,
      messageCount: messages.length,
      canSendMessage:
        snapshot.isOpen &&
        snapshot.composerText.trim().length > 0
    };
  }
}
