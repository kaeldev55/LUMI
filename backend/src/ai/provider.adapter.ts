
export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIRequest {
  messages: AIMessage[];
  temperature?: number;
  maxTokens?: number;
}

export interface AIResponse {
  content: string;
  model: string;
  provider: string;
}

export interface AIProvider {
  generateResponse(input: AIRequest): Promise<AIResponse>;
}

export interface OpenAICompatibleConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
}

export type AIProviderErrorCode =
  | "AI_PROVIDER_TIMEOUT"
  | "AI_PROVIDER_NETWORK_ERROR"
  | "AI_PROVIDER_HTTP_ERROR"
  | "AI_PROVIDER_INVALID_RESPONSE";

export class AIProviderError extends Error {
  constructor(
    public readonly code: AIProviderErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AIProviderError";
  }
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

export class OpenAICompatibleProvider implements AIProvider {
  readonly name = "openai-compatible";

  constructor(
    private readonly config: OpenAICompatibleConfig,
  ) {}

  async generateResponse(
    input: AIRequest,
  ): Promise<AIResponse> {
    const baseUrl = this.config.baseUrl.replace(/\/+$/, "");
    const endpoint = `${baseUrl}/chat/completions`;

    let response: Response;

    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: input.messages,
          temperature: input.temperature ?? 0.7,
          max_tokens: input.maxTokens ?? 800,
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });
    } catch (error) {
      if (
        error instanceof Error &&
        (
          error.name === "TimeoutError" ||
          error.name === "AbortError"
        )
      ) {
        throw new AIProviderError(
          "AI_PROVIDER_TIMEOUT",
          "The AI provider request timed out.",
        );
      }

      throw new AIProviderError(
        "AI_PROVIDER_NETWORK_ERROR",
        "Could not connect to the AI provider.",
      );
    }

    if (!response.ok) {
      throw new AIProviderError(
        "AI_PROVIDER_HTTP_ERROR",
        `The AI provider returned HTTP ${response.status}.`,
      );
    }

    let data: unknown;

    try {
      data = await response.json();
    } catch {
      throw new AIProviderError(
        "AI_PROVIDER_INVALID_RESPONSE",
        "The AI provider returned invalid JSON.",
      );
    }

    if (!isRecord(data) || !Array.isArray(data.choices)) {
      throw new AIProviderError(
        "AI_PROVIDER_INVALID_RESPONSE",
        "The AI provider response has an invalid structure.",
      );
    }

    const firstChoice = data.choices[0];

    if (!isRecord(firstChoice) || !isRecord(firstChoice.message)) {
      throw new AIProviderError(
        "AI_PROVIDER_INVALID_RESPONSE",
        "The AI provider response does not contain a valid message.",
      );
    }

    const rawContent = firstChoice.message.content;

    if (
      typeof rawContent !== "string" ||
      rawContent.trim().length === 0 ||
      rawContent.length > 20_000
    ) {
      throw new AIProviderError(
        "AI_PROVIDER_INVALID_RESPONSE",
        "The AI provider returned empty or oversized content.",
      );
    }

    const model =
      typeof data.model === "string" && data.model.trim().length > 0
        ? data.model
        : this.config.model;

    return {
      content: rawContent.trim(),
      model,
      provider: this.name,
    };
  }
}
