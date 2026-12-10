
export interface PlayerContext {
  position?: {
    x: number;
    y: number;
    z: number;
  };
  dimension?: string;
  health?: number;
  hunger?: number;
}

export interface EnvironmentContext {
  biome?: string;
  weather?: string;
  time?: number;
}

export interface EntitySummary {
  typeId: string;
  name?: string;
  distance?: number;
}

export interface NavigationTarget {
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface WorldContext {
  player?: PlayerContext;
  environment?: EnvironmentContext;
  nearbyEntities?: EntitySummary[];
  activeNavigation?: NavigationTarget | null;
}

export interface StoredWorldContext {
  sessionId: string;
  context: WorldContext;
  receivedAt: number;
  expiresAt: number;
}

export const CONTEXT_TTL_MS = 60 * 1000;
export const MAX_CONTEXT_BYTES = 8 * 1024;

export class ContextService {
  private readonly contexts = new Map<string, StoredWorldContext>();

  private cleanupExpired(): void {
    const now = Date.now();

    for (const [sessionId, stored] of this.contexts) {
      if (now >= stored.expiresAt) {
        this.contexts.delete(sessionId);
      }
    }
  }

  set(
    sessionId: string,
    context: WorldContext,
  ): StoredWorldContext {
    const serialized = JSON.stringify(context);
    const size = Buffer.byteLength(serialized, "utf8");

    if (size > MAX_CONTEXT_BYTES) {
      throw new Error("WORLD_CONTEXT_TOO_LARGE");
    }

    this.cleanupExpired();

    const now = Date.now();

    const stored: StoredWorldContext = {
      sessionId,
      context: structuredClone(context),
      receivedAt: now,
      expiresAt: now + CONTEXT_TTL_MS,
    };

    this.contexts.set(sessionId, stored);

    return structuredClone(stored);
  }

  get(sessionId: string): StoredWorldContext | null {
    this.cleanupExpired();

    const stored = this.contexts.get(sessionId);

    if (!stored) {
      return null;
    }

    return structuredClone(stored);
  }

  delete(sessionId: string): boolean {
    this.cleanupExpired();

    return this.contexts.delete(sessionId);
  }
}

export const contextService = new ContextService();
