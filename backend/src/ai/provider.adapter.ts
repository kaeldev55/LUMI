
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

interface ProviderResponse {
  model?: string;
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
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

    const response = await fetch(endpoint, {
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

    if (!response.ok) {
      throw new Error(
        `AI provider returned HTTP ${response.status}.`,
      );
    }

    const data = await response.json() as ProviderResponse;

    const content = data.choices?.[0]?.message?.content;

    if (typeof content !== "string" || content.length === 0) {
      throw new Error("AI provider returned an invalid response.");
    }

    return {
      content,
      model: data.model ?? this.config.model,
      provider: this.name,
    };
  }
}
