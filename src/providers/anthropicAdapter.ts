import { LLMProvider, StreamChunk, ProviderCapabilities, ProviderConfig } from '../core/provider-interface.js';

export class AnthropicProvider implements LLMProvider {
  private config: ProviderConfig;
  private baseUrl: string;

  constructor(config: ProviderConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || 'https://api.anthropic.com/v1';
  }

  async validateConfig(config?: ProviderConfig): Promise<boolean> {
    if (!config && !this.config.apiKey) return false;
    return !!config?.apiKey || !!this.config.apiKey;
  }

  async *chat(messages: { role: string; content: string }[], options?: { model?: string; temperature?: number; maxTokens?: number; tools?: any[]; stream?: boolean }): AsyncGenerator<StreamChunk> {
    const model = options?.model || this.config.model || 'claude-3-5-sonnet-20241022';
    const temperature = options?.temperature ?? 0.7;
    const maxTokens = options?.maxTokens || 4000;

    // Anthropic API uses a different message format
    const apiMessages = messages.map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    }));

    // Filter out system messages and use system parameter
    const systemMessage = messages.find(m => m.role === 'system')?.content;

    const payload = {
      model,
      max_tokens: maxTokens,
      temperature,
      messages: apiMessages.filter(m => m.role !== 'system'),
      stream: true,
    };

    if (systemMessage) {
      (payload as any).system = systemMessage;
    }

    const response = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      yield { type: 'error', error: `Anthropic API error: ${response.status} ${errorText}` };
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      yield { type: 'error', error: 'No response body from Anthropic' };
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
          if (line.startsWith('event: content_block_delta')) {
            const dataLine = line.substring(16).trim();
            if (dataLine.startsWith('data: ')) {
              const data = dataLine.slice(6);
              try {
                const parsed = JSON.parse(data);
                if (parsed.delta?.text) {
                  yield { type: 'text', content: parsed.delta.text };
                }
              } catch {
                // Skip malformed chunks
              }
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
    // Anthropic uses similar tokenization to OpenAI but with different ratios
    // Approximately 3.5 chars per token for English text
    return Math.ceil(text.length / 3.5);
  }

  getCapabilities(): ProviderCapabilities {
    return {
      streaming: true,
      tools: false, // Tool use not yet implemented
      vision: false,
      maxContextTokens: 200000,
      maxOutputTokens: 4096,
    };
  }

  getBudget() {
    return {
      inputBudget: 200000,
      outputBudget: 4096,
      maxContextTokens: 200000,
      reservedOutputTokens: 2000,
    };
  }
}