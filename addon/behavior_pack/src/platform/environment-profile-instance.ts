import type {
  EnvironmentProfile
} from "./environment-profile.js";

export class EnvironmentProfileStore {
  private profile: EnvironmentProfile | undefined;

  set(profile: EnvironmentProfile): void {
    this.profile = {
      ...profile,
      availableCapabilities: [...profile.availableCapabilities],
      unavailableCapabilities: [...profile.unavailableCapabilities],
      unverifiedCapabilities: [...profile.unverifiedCapabilities]
    };
  }

  get(): EnvironmentProfile | undefined {
    if (!this.profile) {
      return undefined;
    }

    return {
      ...this.profile,
      availableCapabilities: [...this.profile.availableCapabilities],
      unavailableCapabilities: [...this.profile.unavailableCapabilities],
      unverifiedCapabilities: [...this.profile.unverifiedCapabilities]
    };
  }

  clear(): void {
    this.profile = undefined;
  }

  isReady(): boolean {
    return this.profile?.platformStatus === "ready";
  }
}

export const lumiEnvironmentProfile =
  new EnvironmentProfileStore();
