
import {
  INTERFACE_LIMITS,
  type FloatingButtonSize,
  type InterfacePreferences,
  type InterfaceScreen,
  type InterfaceSnapshot,
  type NormalizedPosition
} from "./ui-types.js";

const VALID_SCREENS: InterfaceScreen[] = [
  "home",
  "chat",
  "world",
  "settings"
];

const VALID_BUTTON_SIZES: FloatingButtonSize[] = [
  "compact",
  "standard",
  "large"
];

function createDefaultPreferences(): InterfacePreferences {
  return {
    floatingButtonVisible: true,
    floatingButtonLocked: false,
    floatingButtonSize: "standard",
    floatingButtonOpacity: 1,
    floatingButtonGlow: true,
    floatingButtonPosition: {
      x: 0.92,
      y: 0.5
    },
    systemNotifications: true,
    actionConfirmations: true
  };
}

function clonePreferences(
  preferences: InterfacePreferences
): InterfacePreferences {
  return {
    ...preferences,
    floatingButtonPosition: {
      ...preferences.floatingButtonPosition
    }
  };
}

function validateBoolean(
  value: unknown,
  label: string
): asserts value is boolean {
  if (typeof value !== "boolean") {
    throw new Error(`${label} must be a boolean.`);
  }
}

function validatePosition(
  position: unknown
): asserts position is NormalizedPosition {
  if (
    typeof position !== "object" ||
    position === null
  ) {
    throw new Error("Position must be an object.");
  }

  const candidate = position as {
    x?: unknown;
    y?: unknown;
  };

  if (
    typeof candidate.x !== "number" ||
    typeof candidate.y !== "number" ||
    !Number.isFinite(candidate.x) ||
    !Number.isFinite(candidate.y) ||
    candidate.x < 0 ||
    candidate.x > 1 ||
    candidate.y < 0 ||
    candidate.y > 1
  ) {
    throw new Error(
      "Position coordinates must be normalized between 0 and 1."
    );
  }
}

export class InterfaceStateManager {
  private isOpen = false;
  private activeScreen: InterfaceScreen = "home";
  private composerText = "";
  private revision = 0;

  private preferences: InterfacePreferences =
    createDefaultPreferences();

  open(screen: InterfaceScreen = "home"): void {
    this.validateScreen(screen);

    this.isOpen = true;
    this.activeScreen = screen;
    this.revision++;
  }

  close(): void {
    if (!this.isOpen) {
      return;
    }

    this.isOpen = false;
    this.revision++;
  }

  navigate(screen: InterfaceScreen): void {
    this.validateScreen(screen);

    if (!this.isOpen) {
      throw new Error(
        "Cannot navigate while the interface is closed."
      );
    }

    this.activeScreen = screen;
    this.revision++;
  }

  setComposerText(value: string): void {
    if (typeof value !== "string") {
      throw new Error("Composer text must be a string.");
    }

    if (value.length > INTERFACE_LIMITS.composerLength) {
      throw new Error(
        "Composer text exceeds the maximum length."
      );
    }

    this.composerText = value;
    this.revision++;
  }

  clearComposer(): void {
    if (this.composerText.length === 0) {
      return;
    }

    this.composerText = "";
    this.revision++;
  }

  setFloatingButtonVisible(visible: boolean): void {
    validateBoolean(visible, "Floating button visibility");

    this.preferences.floatingButtonVisible = visible;
    this.revision++;
  }

  setFloatingButtonLocked(locked: boolean): void {
    validateBoolean(locked, "Floating button lock state");

    this.preferences.floatingButtonLocked = locked;
    this.revision++;
  }

  setFloatingButtonSize(size: FloatingButtonSize): void {
    if (!VALID_BUTTON_SIZES.includes(size)) {
      throw new Error("Invalid floating button size.");
    }

    this.preferences.floatingButtonSize = size;
    this.revision++;
  }

  setFloatingButtonOpacity(opacity: number): void {
    if (
      typeof opacity !== "number" ||
      !Number.isFinite(opacity) ||
      opacity < 0.35 ||
      opacity > 1
    ) {
      throw new Error(
        "Floating button opacity must be between 0.35 and 1."
      );
    }

    this.preferences.floatingButtonOpacity = opacity;
    this.revision++;
  }

  setFloatingButtonGlow(enabled: boolean): void {
    validateBoolean(enabled, "Floating button glow");

    this.preferences.floatingButtonGlow = enabled;
    this.revision++;
  }

  setFloatingButtonPosition(
    position: NormalizedPosition
  ): void {
    if (this.preferences.floatingButtonLocked) {
      throw new Error(
        "Floating button position is locked."
      );
    }

    validatePosition(position);

    this.preferences.floatingButtonPosition = {
      x: position.x,
      y: position.y
    };

    this.revision++;
  }

  resetFloatingButtonPosition(): void {
    if (this.preferences.floatingButtonLocked) {
      throw new Error(
        "Floating button position is locked."
      );
    }

    this.preferences.floatingButtonPosition = {
      x: 0.92,
      y: 0.5
    };

    this.revision++;
  }

  setSystemNotifications(enabled: boolean): void {
    validateBoolean(enabled, "System notifications");

    this.preferences.systemNotifications = enabled;
    this.revision++;
  }

  setActionConfirmations(enabled: boolean): void {
    validateBoolean(enabled, "Action confirmations");

    this.preferences.actionConfirmations = enabled;
    this.revision++;
  }

  resetSettings(): void {
    this.preferences = createDefaultPreferences();
    this.revision++;
  }

  getSnapshot(): InterfaceSnapshot {
    return {
      isOpen: this.isOpen,
      activeScreen: this.activeScreen,
      composerText: this.composerText,
      preferences: clonePreferences(this.preferences),
      revision: this.revision
    };
  }

  private validateScreen(screen: InterfaceScreen): void {
    if (!VALID_SCREENS.includes(screen)) {
      throw new Error("Invalid interface screen.");
    }
  }
}
