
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

  if (!providerName || !baseUrl || !apiKey || !model) {
    return null;
  }

  if (providerName !== "openai-compatible") {
    throw new Error(
      `Unsupported LUMI AI provider: ${providerName}`,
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

  if (parsedUrl.username || parsedUrl.password) {
    throw new Error(
      "AI provider URL must not contain embedded credentials.",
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
