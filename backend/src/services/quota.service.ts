
import {
  getDailyRequestLimit,
  getGlobalDailyRequestLimit,
} from "../config/env.js";

export interface QuotaConfig {
  dailyRequestLimit: number;
  globalDailyRequestLimit: number;
}

export interface QuotaUsage {
  clientId: string;
  date: string;
  requestsUsed: number;
  requestsRemaining: number;
  limit: number;
}

export interface GlobalQuotaUsage {
  date: string;
  requestsUsed: number;
  requestsRemaining: number;
  limit: number;
}

export interface QuotaResult {
  allowed: boolean;
  user: QuotaUsage;
  global: GlobalQuotaUsage;
  reason?: "USER_LIMIT_REACHED" | "GLOBAL_LIMIT_REACHED";
}

interface DailyCounter {
  date: string;
  requests: number;
}

export class QuotaService {
  private readonly users = new Map<string, DailyCounter>();

  private globalCounter: DailyCounter = {
    date: this.getToday(),
    requests: 0,
  };

  private readonly maxTrackedUsers = 10_000;

  constructor(private readonly config: QuotaConfig) {}

  private getToday(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private resetIfNeeded(): void {
    const today = this.getToday();

    if (this.globalCounter.date !== today) {
      this.globalCounter = {
        date: today,
        requests: 0,
      };
    }

    for (const [clientId, counter] of this.users) {
      if (counter.date !== today) {
        this.users.delete(clientId);
      }
    }
  }

  private getUserCounter(clientId: string): DailyCounter {
    const today = this.getToday();
    const existing = this.users.get(clientId);

    if (existing?.date === today) {
      return existing;
    }

    if (this.users.size >= this.maxTrackedUsers) {
      const oldestClientId = this.users.keys().next().value;

      if (oldestClientId !== undefined) {
        this.users.delete(oldestClientId);
      }
    }

    const counter: DailyCounter = {
      date: today,
      requests: 0,
    };

    this.users.set(clientId, counter);

    return counter;
  }

  consume(clientId: string): QuotaResult {
    this.resetIfNeeded();

    const user = this.getUserCounter(clientId);
    const global = this.globalCounter;

    if (global.requests >= this.config.globalDailyRequestLimit) {
      return this.createResult(
        clientId,
        false,
        "GLOBAL_LIMIT_REACHED",
      );
    }

    if (user.requests >= this.config.dailyRequestLimit) {
      return this.createResult(
        clientId,
        false,
        "USER_LIMIT_REACHED",
      );
    }

    user.requests += 1;
    global.requests += 1;

    return this.createResult(clientId, true);
  }

  getUsage(clientId: string): QuotaResult {
    this.resetIfNeeded();
    this.getUserCounter(clientId);

    return this.createResult(clientId, true);
  }

  private createResult(
    clientId: string,
    allowed: boolean,
    reason?: QuotaResult["reason"],
  ): QuotaResult {
    const user = this.getUserCounter(clientId);
    const global = this.globalCounter;

    return {
      allowed,
      user: {
        clientId,
        date: user.date,
        requestsUsed: user.requests,
        requestsRemaining: Math.max(
          0,
          this.config.dailyRequestLimit - user.requests,
        ),
        limit: this.config.dailyRequestLimit,
      },
      global: {
        date: global.date,
        requestsUsed: global.requests,
        requestsRemaining: Math.max(
          0,
          this.config.globalDailyRequestLimit - global.requests,
        ),
        limit: this.config.globalDailyRequestLimit,
      },
      ...(reason ? { reason } : {}),
    };
  }
}

export const quotaService = new QuotaService({
  dailyRequestLimit: getDailyRequestLimit(),
  globalDailyRequestLimit: getGlobalDailyRequestLimit(),
});
