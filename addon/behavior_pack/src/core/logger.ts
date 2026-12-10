import { lumiConfig } from "./config.js";

export type LumiLogLevel =
  | "DEBUG"
  | "INFO"
  | "WARN"
  | "ERROR";

export interface LumiLogEntry {
  timestamp: number;
  level: LumiLogLevel;
  module: string;
  message: string;
}

const LEVEL_PRIORITY: Record<LumiLogLevel, number> = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3
};

export class LumiLogger {
  private readonly entries: LumiLogEntry[] = [];

  log(
    level: LumiLogLevel,
    module: string,
    message: string
  ): void {
    const minimumLevel = lumiConfig.get("logLevel");

    if (
      LEVEL_PRIORITY[level] <
      LEVEL_PRIORITY[minimumLevel]
    ) {
      return;
    }

    const entry: LumiLogEntry = {
      timestamp: Date.now(),
      level,
      module,
      message
    };

    this.entries.push(entry);

    const maxEntries = lumiConfig.get("maxLogEntries");

    while (this.entries.length > maxEntries) {
      this.entries.shift();
    }

    const formatted =
      `[LUMI][${level}][${module}] ${message}`;

    switch (level) {
      case "DEBUG":
        console.debug(formatted);
        break;
      case "INFO":
        console.info(formatted);
        break;
      case "WARN":
        console.warn(formatted);
        break;
      case "ERROR":
        console.error(formatted);
        break;
    }
  }

  debug(module: string, message: string): void {
    this.log("DEBUG", module, message);
  }

  info(module: string, message: string): void {
    this.log("INFO", module, message);
  }

  warn(module: string, message: string): void {
    this.log("WARN", module, message);
  }

  error(module: string, message: string): void {
    this.log("ERROR", module, message);
  }

  getEntries(): LumiLogEntry[] {
    return this.entries.map(entry => ({ ...entry }));
  }

  clear(): void {
    this.entries.length = 0;
  }

  getCount(): number {
    return this.entries.length;
  }
}

export const lumiLogger = new LumiLogger();
