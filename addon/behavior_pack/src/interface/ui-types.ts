
export type InterfaceScreen =
  | "home"
  | "chat"
  | "world"
  | "settings";

export type FloatingButtonSize =
  | "compact"
  | "standard"
  | "large";

export interface NormalizedPosition {
  x: number;
  y: number;
}

export interface InterfacePreferences {
  floatingButtonVisible: boolean;
  floatingButtonLocked: boolean;
  floatingButtonSize: FloatingButtonSize;
  floatingButtonOpacity: number;
  floatingButtonGlow: boolean;
  floatingButtonPosition: NormalizedPosition;

  systemNotifications: boolean;
  actionConfirmations: boolean;
}

export interface InterfaceSnapshot {
  isOpen: boolean;
  activeScreen: InterfaceScreen;
  composerText: string;
  preferences: InterfacePreferences;
  revision: number;
}

export type ChatMessageRole =
  | "user"
  | "assistant"
  | "system";

export interface ChatMessage {
  id: string;
  role: ChatMessageRole;
  text: string;
  timestamp: number;
}

export const INTERFACE_LIMITS = {
  composerLength: 2000,
  messageLength: 2000,
  conversationMessages: 80
} as const;
