export type CapabilityStatus =
  | "available"
  | "unavailable"
  | "unverified";

export interface CapabilityDefinition {
  id: string;
  description: string;
  status: CapabilityStatus;
  reason: string;
}

export class CapabilityRegistry {
  private readonly capabilities = new Map<
    string,
    CapabilityDefinition
  >();

  constructor(definitions: CapabilityDefinition[] = []) {
    for (const definition of definitions) {
      this.register(definition);
    }
  }

  register(definition: CapabilityDefinition): void {
    const id = definition.id.trim();

    if (!/^[a-z0-9._-]{2,64}$/.test(id)) {
      throw new Error(`Invalid capability ID: ${id}`);
    }

    if (this.capabilities.has(id)) {
      throw new Error(`Capability already registered: ${id}`);
    }

    this.validateText(definition.description, "description");
    this.validateText(definition.reason, "reason");

    this.capabilities.set(id, {
      ...definition,
      id
    });
  }

  update(
    id: string,
    status: CapabilityStatus,
    reason: string
  ): void {
    const current = this.capabilities.get(id);

    if (!current) {
      throw new Error(`Unknown capability: ${id}`);
    }

    this.validateText(reason, "reason");

    this.capabilities.set(id, {
      ...current,
      status,
      reason
    });
  }

  get(id: string): CapabilityDefinition | undefined {
    const capability = this.capabilities.get(id);

    return capability
      ? { ...capability }
      : undefined;
  }

  list(): CapabilityDefinition[] {
    return Array.from(
      this.capabilities.values(),
      capability => ({ ...capability })
    );
  }

  isAvailable(id: string): boolean {
    return this.capabilities.get(id)?.status === "available";
  }

  getCount(): number {
    return this.capabilities.size;
  }

  private validateText(
    value: string,
    field: string
  ): void {
    if (
      typeof value !== "string" ||
      value.trim().length === 0 ||
      value.length > 240
    ) {
      throw new Error(`Invalid capability ${field}.`);
    }
  }
}
