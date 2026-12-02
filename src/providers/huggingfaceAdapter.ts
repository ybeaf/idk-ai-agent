import { LLMProvider, StreamChunk, ProviderCapabilities, ProviderConfig } from '../core/provider-interface.js';

export class HuggingFaceInferenceProvider implements LLMProvider {
  private config: ProviderConfig;
  private baseUrl: string;

  constructor(config: ProviderConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || 'https://api-inference.huggingface.co';
  }

  async validateConfig(config?: ProviderConfig): Promise<boolean> {
    if (!config && !this.config.apiKey) return false;
    return !!config?.apiKey || !!this.config.apiKey;
  }

  async *chat(messages: { role: string; content: string }[], options?: { model?: string; temperature?: number; maxTokens?: number; tools?: any[]; stream?: boolean }): AsyncGenerator<StreamChunk> {
    const model = options?.model || 'meta-llama/Llama-3.1-8B-Instruct';
    const temperature = options?.temperature ?? 0.7;
    const maxTokens = options?.maxTokens || 4000;

    const payload = {
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: true,
    };

    const response = await fetch(`${this.baseUrl}/models/${model}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      yield { type: 'error', error: `HuggingFace API error: ${response.status} ${errorText}` };
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      yield { type: 'error', error: 'No response body from HuggingFace' };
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
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;
            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta;
              if (delta?.content) {
                yield { type: 'text', content: delta.content };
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
    return Math.ceil(text.length / 4);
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