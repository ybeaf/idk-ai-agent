import { LLMProvider, StreamChunk, ProviderCapabilities, ProviderConfig } from '../core/provider-interface.js';

export class BedrockProvider implements LLMProvider {
  private config: ProviderConfig;
  private baseUrl: string;

  constructor(config: ProviderConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || 'https://bedrock.us-east-1.amazonaws.com';
  }

  async validateConfig(config?: ProviderConfig): Promise<boolean> {
    if (!config && !this.config.apiKey) return false;
    return !!config?.apiKey || !!this.config.apiKey;
  }

  async *chat(messages: { role: string; content: string }[], options?: { model?: string; temperature?: number; maxTokens?: number; tools?: any[]; stream?: boolean }): AsyncGenerator<StreamChunk> {
    const model = options?.model || 'anthropic.claude-3-5-sonnet-20241022-v2:0';
    const temperature = options?.temperature ?? 0.7;
    const maxTokens = options?.maxTokens || 4000;

    const payload = {
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: true,
    };

    const response = await fetch(`${this.baseUrl}/model/${model}/converse`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Amz-Date': new Date().toISOString(),
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      yield { type: 'error', error: `Bedrock API error: ${response.status} ${errorText}` };
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      yield { type: 'error', error: 'No response body from Bedrock' };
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
          if (line.includes('message')) {
            try {
              const data = JSON.parse(line);
              if (data?.message?.content?.text) {
                yield { type: 'text', content: data.message.content.text };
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
      maxContextTokens: 200000,
      maxOutputTokens: 8192,
    };
  }

  getBudget() {
    return {
      inputBudget: 150000,
      outputBudget: 8192,
      maxContextTokens: 200000,
      reservedOutputTokens: 4000,
    };
  }
}