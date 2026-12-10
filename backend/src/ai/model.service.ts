
import {
  OpenAICompatibleProvider,
  type AIProvider,
  type AIMessage,
} from "./provider.adapter.js";

import { buildChatMessages } from "./prompt.builder.js";

import type { WorldContext } from "../services/context.service.js";

let providerInstance: AIProvider | null = null;
let initializationAttempted = false;
let initializationError: Error | null = null;

function initializeProvider(): AIProvider | null {
  const providerName = (
    process.env.LUMI_AI_PROVIDER ?? ""
  ).trim();

  const baseUrl = (
    process.env.LUMI_AI_BASE_URL ?? ""
  ).trim();

  const apiKey = (
    process.env.LUMI_AI_API_KEY ?? ""
  ).trim();

  const model = (
    process.env.LUMI_AI_MODEL ?? ""
  ).trim();

  const configuredValues = [
    providerName,
    baseUrl,
    apiKey,
    model,
  ];

  const configuredCount = configuredValues.filter(
    Boolean,
  ).length;

  if (configuredCount === 0) {
    return null;
  }

  if (configuredCount !== configuredValues.length) {
    throw new Error(
      "AI provider configuration is incomplete.",
    );
  }

  if (providerName !== "openai-compatible") {
    throw new Error("Unsupported LUMI AI provider.");
  }

  if (
    apiKey.length > 4096 ||
    /^your-api-key/i.test(apiKey) ||
    /^your-model-name$/i.test(model)
  ) {
    throw new Error(
      "AI provider credentials or model configuration are invalid.",
    );
  }

  if (baseUrl.length > 2048 || model.length > 200) {
    throw new Error(
      "AI provider configuration exceeds allowed limits.",
    );
  }

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new Error("Invalid LUMI_AI_BASE_URL.");
  }

  const isLocalhost =
    parsedUrl.hostname === "localhost" ||
    parsedUrl.hostname === "127.0.0.1";

  if (
    parsedUrl.protocol !== "https:" &&
    !(parsedUrl.protocol === "http:" && isLocalhost)
  ) {
    throw new Error(
      "AI provider URL must use HTTPS, except localhost.",
    );
  }

  if (
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash ||
    parsedUrl.hostname.endsWith(".example")
  ) {
    throw new Error(
      "AI provider URL contains unsupported configuration.",
    );
  }

  return new OpenAICompatibleProvider({
    baseUrl,
    apiKey,
    model,
    timeoutMs: 30_000,
  });
}

export function getAIProvider(): AIProvider | null {
  if (!initializationAttempted) {
    initializationAttempted = true;

    try {
      providerInstance = initializeProvider();
    } catch (error) {
      initializationError =
        error instanceof Error
          ? error
          : new Error("AI provider initialization failed.");
    }
  }

  if (initializationError) {
    throw initializationError;
  }

  return providerInstance;
}

export async function generateAIResponse(
  history: AIMessage[],
  worldContext?: WorldContext | null,
) {
  const provider = getAIProvider();

  if (!provider) {
    throw new Error("AI_PROVIDER_NOT_CONFIGURED");
  }

  const messages = buildChatMessages(
    history,
    worldContext,
  );

  return provider.generateResponse({
    messages,
    temperature: 0.7,
    maxTokens: 800,
  });
}
