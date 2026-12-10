
import { randomUUID } from "node:crypto";

import type { AIMessage } from "../ai/provider.adapter.js";
import { contextService } from "./context.service.js";

export interface ChatSession {
  id: string;
  clientId: string;
  messages: AIMessage[];
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

export const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
export const MAX_MESSAGES = 20;
export const MAX_SESSIONS = 1000;

export class SessionCapacityError extends Error {
  constructor() {
    super("All session slots are currently busy.");
    this.name = "SessionCapacityError";
  }
}

export class SessionService {
  private readonly sessions = new Map<string, ChatSession>();
  private readonly sessionQueues = new Map<string, Promise<void>>();

  private removeSession(sessionId: string): void {
    this.sessions.delete(sessionId);
    contextService.delete(sessionId);
  }

  private cleanupExpired(): void {
    const now = Date.now();

    for (const [id, session] of this.sessions) {
      if (this.sessionQueues.has(id)) {
        continue;
      }

      if (now >= session.expiresAt) {
        this.removeSession(id);
      }
    }
  }

  private evictOldestSession(): boolean {
    let oldest: ChatSession | null = null;

    for (const session of this.sessions.values()) {
      if (this.sessionQueues.has(session.id)) {
        continue;
      }

      if (!oldest || session.updatedAt < oldest.updatedAt) {
        oldest = session;
      }
    }

    if (!oldest) {
      return false;
    }

    this.removeSession(oldest.id);
    return true;
  }

  create(clientId: string): ChatSession {
    this.cleanupExpired();

    while (this.sessions.size >= MAX_SESSIONS) {
      if (!this.evictOldestSession()) {
        throw new SessionCapacityError();
      }
    }

    const now = Date.now();

    const session: ChatSession = {
      id: randomUUID(),
      clientId,
      messages: [],
      createdAt: now,
      updatedAt: now,
      expiresAt: now + SESSION_TTL_MS,
    };

    this.sessions.set(session.id, session);

    return structuredClone(session);
  }

  get(
    sessionId: string,
    clientId: string,
  ): ChatSession | null {
    this.cleanupExpired();

    const session = this.sessions.get(sessionId);

    if (!session || session.clientId !== clientId) {
      return null;
    }

    return structuredClone(session);
  }

  addMessages(
    sessionId: string,
    clientId: string,
    messages: AIMessage[],
  ): ChatSession | null {
    this.cleanupExpired();

    const session = this.sessions.get(sessionId);

    if (!session || session.clientId !== clientId) {
      return null;
    }

    session.messages.push(...structuredClone(messages));

    if (session.messages.length > MAX_MESSAGES) {
      session.messages.splice(
        0,
        session.messages.length - MAX_MESSAGES,
      );
    }

    const now = Date.now();

    session.updatedAt = now;
    session.expiresAt = now + SESSION_TTL_MS;

    return structuredClone(session);
  }

  addMessage(
    sessionId: string,
    clientId: string,
    message: AIMessage,
  ): ChatSession | null {
    return this.addMessages(sessionId, clientId, [message]);
  }

  async runExclusive<T>(
    sessionId: string,
    task: () => Promise<T>,
  ): Promise<T> {
    const previous =
      this.sessionQueues.get(sessionId) ?? Promise.resolve();

    let release!: () => void;

    const current = new Promise<void>((resolve) => {
      release = resolve;
    });

    this.sessionQueues.set(sessionId, current);

    await previous;

    try {
      return await task();
    } finally {
      release();

      if (this.sessionQueues.get(sessionId) === current) {
        this.sessionQueues.delete(sessionId);
      }
    }
  }

  delete(
    sessionId: string,
    clientId: string,
  ): boolean {
    this.cleanupExpired();

    const session = this.sessions.get(sessionId);

    if (!session || session.clientId !== clientId) {
      return false;
    }

    this.removeSession(sessionId);

    return true;
  }
}

export const sessionService = new SessionService();
