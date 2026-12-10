import type {
  CapabilityRegistry
} from "./capability-registry.js";

export interface RuntimeCapabilityCheck {
  id: string;
  description: string;
  probe: () => boolean;
}

export interface RuntimeCapabilityResult {
  id: string;
  available: boolean;
  reason: string;
}

export class RuntimeCapabilityDetector {
  constructor(
    private readonly registry: CapabilityRegistry
  ) {}

  detect(
    checks: RuntimeCapabilityCheck[]
  ): RuntimeCapabilityResult[] {
    const results: RuntimeCapabilityResult[] = [];

    for (const check of checks) {
      let available = false;
      let reason = "";

      try {
        available = check.probe();

        reason = available
          ? check.description
          : "Required Minecraft API surface was not detected.";
      } catch {
        available = false;
        reason = "Runtime capability probe failed safely.";
      }

      this.registry.update(
        check.id,
        available ? "available" : "unavailable",
        reason
      );

      results.push({
        id: check.id,
        available,
        reason
      });
    }

    return results;
  }
}
