
import { randomUUID } from "node:crypto";

import type { AIMessage } from "../ai/provider.adapter.js";

export interface ChatSession {
  id: string;
  clientId: string;
  messages: AIMessage[];
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_MESSAGES = 20;

export class SessionService {
  private readonly sessions = new Map<string, ChatSession>();

  private cleanupExpired(): void {
    const now = Date.now();

    for (const [id, session] of this.sessions) {
      if (now >= session.expiresAt) {
        this.sessions.delete(id);
      }
    }
  }

  create(clientId: string): ChatSession {
    this.cleanupExpired();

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

    return this.sessions.delete(sessionId);
  }
}

export const sessionService = new SessionService();
