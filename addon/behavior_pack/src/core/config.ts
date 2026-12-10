export interface LumiConfig {
  debugMode: boolean;
  logLevel: "DEBUG" | "INFO" | "WARN" | "ERROR";
  maxLogEntries: number;
  enableDiagnostics: boolean;
  enableEventBus: boolean;
}

export const DEFAULT_LUMI_CONFIG: Readonly<LumiConfig> = {
  debugMode: false,
  logLevel: "INFO",
  maxLogEntries: 200,
  enableDiagnostics: true,
  enableEventBus: true
};

export class LumiConfigManager {
  private config: LumiConfig = {
    ...DEFAULT_LUMI_CONFIG
  };

  get<K extends keyof LumiConfig>(
    key: K
  ): LumiConfig[K] {
    return this.config[key];
  }

  getAll(): Readonly<LumiConfig> {
    return Object.freeze({ ...this.config });
  }

  update<K extends keyof LumiConfig>(
    key: K,
    value: LumiConfig[K]
  ): void {
    this.validate(key, value);

    this.config = {
      ...this.config,
      [key]: value
    };
  }

  reset(): void {
    this.config = {
      ...DEFAULT_LUMI_CONFIG
    };
  }

  private validate<K extends keyof LumiConfig>(
    key: K,
    value: LumiConfig[K]
  ): void {
    switch (key) {
      case "debugMode":
      case "enableDiagnostics":
      case "enableEventBus":
        if (typeof value !== "boolean") {
          throw new Error(`Invalid boolean config: ${key}`);
        }
        break;

      case "logLevel":
        if (
          !["DEBUG", "INFO", "WARN", "ERROR"].includes(
            value as string
          )
        ) {
          throw new Error("Invalid log level.");
        }
        break;

      case "maxLogEntries":
        if (
          typeof value !== "number" ||
          !Number.isInteger(value) ||
          value < 50 ||
          value > 1000
        ) {
          throw new Error(
            "maxLogEntries must be an integer between 50 and 1000."
          );
        }
        break;
    }
  }
}

export const lumiConfig = new LumiConfigManager();
