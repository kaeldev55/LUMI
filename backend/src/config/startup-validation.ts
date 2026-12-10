
import {
  getDailyRequestLimit,
  getGlobalDailyRequestLimit,
  getPort,
} from "./env.js";

import { getAIProvider } from "../ai/model.service.js";

export function validateStartupConfig(): void {
  getPort();
  getDailyRequestLimit();
  getGlobalDailyRequestLimit();

  const provider = getAIProvider();

  if (provider) {
    console.info("[LUMI] AI provider configuration: READY");
  } else {
    console.info(
      "[LUMI] AI provider is not configured. Chat requests will remain unavailable.",
    );
  }

  console.info(
    "[LUMI] Startup configuration validation: PASSED",
  );
}
