import type { Message, TokenBudget } from '../models/types.ts';
import type { LLMProvider, StreamChunk, ProviderTool, ProviderCapabilities } from '../core/provider-interface.ts';

const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';

export class OpenRouterProvider implements LLMProvider {
  id = 'openrouter';
  name = 'OpenRouter';
  capabilities: ProviderCapabilities = {
    streaming: true,
    toolUse: true,
    vision: true,
    embeddings: false,
    maxContextTokens: 128_000,
    maxOutputTokens: 32_000,
  };

  private apiKey: string;
  private baseUrl: string;
  private model: string;

  constructor(config: { apiKey: string; baseUrl?: string; model: string }) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
    this.model = config.model;
  }

  async *chat(
    messages: Message[] | { role: string; content: string }[],
    options?: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      tools?: ProviderTool[];
      signal?: AbortSignal;
    }
  ): AsyncGenerator<StreamChunk> {
    const url = `${this.baseUrl}/chat/completions`;
    const body: Record<string, unknown> = {
      model: this.model,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 2048,
      stream: true,
    };
    if (options?.tools && options.tools.length > 0) {
      body.tools = options.tools.map((t) => ({
        type: 'function',
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        },
      }));
    }

    let inputTokens = 0;
    let outputTokens = 0;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:5173',
          'X-Title': 'Ultra-Lightweight AI Agent',
        },
        body: JSON.stringify(body),
        signal: options?.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`OpenRouter API error ${response.status}: ${errText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body for streaming');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (options?.signal?.aborted) {
          yield { type: 'error', error: 'Generation aborted by user' };
          return;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          const data = trimmed.slice(6);
          if (data === '[DONE]') {
            yield { type: 'done', usage: { inputTokens, outputTokens } };
            return;
          }
          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta;
            if (delta?.content) {
              outputTokens += delta.content.length;
              yield { type: 'text', content: delta.content };
            } else if (delta?.tool_calls) {
              yield {
                type: 'tool_call',
                toolCall: {
                  id: delta.tool_calls[0]?.id ?? '',
                  name: delta.tool_calls[0]?.function?.name ?? '',
                  arguments: JSON.parse(delta.tool_calls[0]?.function?.arguments ?? '{}'),
                },
              };
            }
            if (parsed.usage) {
              inputTokens = parsed.usage.prompt_tokens;
              outputTokens = parsed.usage.completion_tokens;
            }
          } catch {
            // skip malformed JSON
          }
        }
      }
      yield { type: 'done', usage: { inputTokens, outputTokens } };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      yield { type: 'error', error: message };
    }
  }

  async validateConfig(config?: { apiKey?: string; model?: string }): Promise<boolean> {
    const key = config?.apiKey ?? this.apiKey;
    const model = config?.model ?? this.model;
    return !!key && key.length > 0 && !!model;
  }

  getBudget(): TokenBudget {
    return {
      inputBudget: 100_000,
      outputBudget: 16_000,
      maxContextTokens: this.capabilities.maxContextTokens,
      reservedOutputTokens: 4_000,
    };
  }
}