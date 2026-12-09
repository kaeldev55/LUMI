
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

export class SessionService {
  private readonly sessions = new Map<string, ChatSession>();

  private removeSession(sessionId: string): void {
    this.sessions.delete(sessionId);
    contextService.delete(sessionId);
  }

  private cleanupExpired(): void {
    const now = Date.now();

    for (const [id, session] of this.sessions) {
      if (now >= session.expiresAt) {
        this.removeSession(id);
      }
    }
  }

  private evictOldestSession(): void {
    let oldest: ChatSession | null = null;

    for (const session of this.sessions.values()) {
      if (
        !oldest ||
        session.updatedAt < oldest.updatedAt
      ) {
        oldest = session;
      }
    }

    if (oldest) {
      this.removeSession(oldest.id);
    }
  }

  create(clientId: string): ChatSession {
    this.cleanupExpired();

    while (this.sessions.size >= MAX_SESSIONS) {
      this.evictOldestSession();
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

    return session;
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

    return session;
  }

  addMessage(
    sessionId: string,
    clientId: string,
    message: AIMessage,
  ): ChatSession | null {
    const session = this.get(sessionId, clientId);

    if (!session) {
      return null;
    }

    session.messages.push(message);

    if (session.messages.length > MAX_MESSAGES) {
      session.messages.splice(
        0,
        session.messages.length - MAX_MESSAGES,
      );
    }

    const now = Date.now();

    session.updatedAt = now;
    session.expiresAt = now + SESSION_TTL_MS;

    return session;
  }

  delete(
    sessionId: string,
    clientId: string,
  ): boolean {
    const session = this.get(sessionId, clientId);

    if (!session) {
      return false;
    }

    this.removeSession(sessionId);

    return true;
  }
}

export const sessionService = new SessionService();
