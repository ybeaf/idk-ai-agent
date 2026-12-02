import { LLMProvider, StreamChunk, ProviderCapabilities, ProviderConfig } from '../core/provider-interface.js';

export class QwenProvider implements LLMProvider {
  private config: ProviderConfig;
  private baseUrl: string;

  constructor(config: ProviderConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation';
  }

  async validateConfig(config?: ProviderConfig): Promise<boolean> {
    if (!config && !this.config.apiKey) return false;
    return !!config?.apiKey || !!this.config.apiKey;
  }

  async *chat(messages: { role: string; content: string }[], options?: { model?: string; temperature?: number; maxTokens?: number; tools?: any[]; stream?: boolean }): AsyncGenerator<StreamChunk> {
    const model = options?.model || 'qwen-turbo';
    const temperature = options?.temperature ?? 0.7;
    const maxTokens = options?.maxTokens || 4000;

    const payload = {
      model,
      input: {
        messages,
      },
      parameters: {
        temperature,
        max_tokens: maxTokens,
      },
    };

    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      yield { type: 'error', error: `Qwen API error: ${response.status} ${errorText}` };
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      yield { type: 'error', error: 'No response body from Qwen' };
      return;
    }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (line.includes('output')) {
            try {
              const data = JSON.parse(line);
              if (data.output?.choices?.[0]?.message?.content) {
                yield { type: 'text', content: data.output.choices[0].message.content };
              }
            } catch {
              // Skip malformed chunks
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    yield { type: 'done' };
  }

  async countTokens(text: string): Promise<number> {
    return Math.ceil(text.length / 3.5);
  }

  getCapabilities(): ProviderCapabilities {
    return {
      streaming: true,
      tools: false,
      vision: false,
      maxContextTokens: 32768,
      maxOutputTokens: 8192,
    };
  }

  getBudget() {
    return {
      inputBudget: 50000,
      outputBudget: 8192,
      maxContextTokens: 32768,
      reservedOutputTokens: 2000,
    };
  }
}