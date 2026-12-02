import type { Message, ProviderConfig, TokenBudget } from '../models/types.ts';

// Re-export ProviderConfig for consumers
export type { ProviderConfig };

export interface StreamChunk {
  type: 'text' | 'tool_call' | 'done' | 'error' | 'result';
  content?: string;
  toolCall?: {
    id: string;
    name: string;
    arguments: Record<string, unknown>;
  };
  toolCalls?: unknown[];
  result?: unknown;
  error?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

export interface ProviderCapabilities {
  streaming: boolean;
  /** Some adapters use `tools`, others `toolUse`. Both accepted. */
  toolUse?: boolean;
  tools?: boolean;
  vision: boolean;
  embeddings?: boolean;
  maxContextTokens: number;
  maxOutputTokens: number;
}

export interface LLMProvider {
  id?: string;
  name?: string;
  capabilities?: ProviderCapabilities;

  /**
   * Send a message and receive streaming chunks.
   * If streaming is false, yields a single text chunk followed by done.
   */
  chat(
    messages: Message[] | { role: string; content: string }[],
    options?: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      tools?: ProviderTool[] | unknown[];
      stream?: boolean;
      signal?: AbortSignal;
    }
  ): AsyncGenerator<StreamChunk>;

  /**
   * Validate provider configuration (e.g., check API key format).
   */
  validateConfig(config?: ProviderConfig): Promise<boolean>;

  /**
   * Get context budget info from provider metadata or conservative estimate.
   */
  getBudget(): TokenBudget;

  /**
   * Optional token counting helper. Not all adapters implement it.
   */
  countTokens?(text: string): Promise<number>;

  /**
   * Optional capability getter. Not all adapters implement it.
   */
  getCapabilities?(): ProviderCapabilities;
}

export interface ProviderTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface ProviderFactory {
  create(config: ProviderConfig): LLMProvider;
  providerId: string;
}
