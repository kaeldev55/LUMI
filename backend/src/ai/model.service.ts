
import {
  OpenAICompatibleProvider,
  type AIProvider,
} from "./provider.adapter.js";

import { buildChatMessages } from "./prompt.builder.js";

let providerInstance: AIProvider | null = null;
let initializationAttempted = false;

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

  if (
    !providerName ||
    !baseUrl ||
    !apiKey ||
    !model
  ) {
    return null;
  }

  if (providerName !== "openai-compatible") {
    throw new Error(
      `Unsupported LUMI AI provider: ${providerName}`,
    );
  }

  const parsedUrl = new URL(baseUrl);

  if (
    parsedUrl.protocol !== "https:" &&
    parsedUrl.hostname !== "localhost" &&
    parsedUrl.hostname !== "127.0.0.1"
  ) {
    throw new Error("AI provider URL must use HTTPS.");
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
    providerInstance = initializeProvider();
    initializationAttempted = true;
  }

  return providerInstance;
}

export async function generateAIResponse(
  userMessage: string,
) {
  const provider = getAIProvider();

  if (!provider) {
    throw new Error("AI_PROVIDER_NOT_CONFIGURED");
  }

  return provider.generateResponse({
    messages: buildChatMessages(userMessage),
    temperature: 0.7,
    maxTokens: 800,
  });
}
