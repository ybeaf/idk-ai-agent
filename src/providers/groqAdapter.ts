import { LLMProvider, StreamChunk, ProviderCapabilities, ProviderConfig } from '../core/provider-interface.js';

export class GroqProvider implements LLMProvider {
  private config: ProviderConfig;
  private baseUrl: string;

  constructor(config: ProviderConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || 'https://api.groq.com/v1';
  }

  async validateConfig(config?: ProviderConfig): Promise<boolean> {
    if (!config && !this.config.apiKey) return false;
    return !!config?.apiKey || !!this.config.apiKey;
  }

  async *chat(messages: { role: string; content: string }[], options?: { model?: string; temperature?: number; maxTokens?: number; tools?: any[]; stream?: boolean }): AsyncGenerator<StreamChunk> {
    const model = options?.model || 'groq/gpt-4o-mini';
    const temperature = options?.temperature ?? 0.7;
    const maxTokens = options?.maxTokens || 4000;

    // Groq uses a different API endpoint and format
    const payload = {
      model,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
      temperature,
      max_tokens: maxTokens,
      stream: true,
    };

    const url = `${this.baseUrl}/v1/messages`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GROQ-API-KEY': this.config.apiKey!,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      yield { type: 'error', error: `Groq API error: ${response.status} ${errorText}` };
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      yield { type: 'error', error: 'No response body from Groq' };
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
              // Groq returns results in a specific structure
              if (parsed.results?.[0]) {
                yield { type: 'result', result: parsed.results[0] };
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
      maxContextTokens: 4096,
      maxOutputTokens: 8192,
    };
  }

  getBudget() {
    return {
      inputBudget: 50000,
      outputBudget: 8192,
      maxContextTokens: 4096,
      reservedOutputTokens: 2000,
    };
  }
}