// Model metadata: context-window limits and capabilities per provider/model.
// Used by Smart Context Manager to determine context limits and output budgets.
// If exact limit is unknown, a conservative estimate is used (per spec).

export interface ModelMetadata {
  id: string; // canonical id, e.g. "openai/gpt-4o-mini"
  provider: string;
  contextWindow: number; // max input+output tokens
  maxOutput: number; // max output tokens
  source: 'known' | 'estimated' | 'user'; // provenance of the numbers
}

// Known limits for popular models. Values are conservative where uncertain.
// Users may override any of these via manual config (source: 'user').
const KNOWN_MODELS: Record<string, { contextWindow: number; maxOutput: number }> = {
  // OpenAI
  'openai/gpt-4o': { contextWindow: 128000, maxOutput: 16384 },
  'openai/gpt-4o-mini': { contextWindow: 128000, maxOutput: 16384 },
  'openai/gpt-4-turbo': { contextWindow: 128000, maxOutput: 4096 },
  'openai/gpt-4': { contextWindow: 8192, maxOutput: 4096 },
  'openai/gpt-3.5-turbo': { contextWindow: 16385, maxOutput: 4096 },
  'openai/o1': { contextWindow: 200000, maxOutput: 100000 },
  'openai/o1-mini': { contextWindow: 128000, maxOutput: 65536 },
  'openai/o3-mini': { contextWindow: 200000, maxOutput: 100000 },
  // Anthropic
  'anthropic/claude-3-5-sonnet': { contextWindow: 200000, maxOutput: 8192 },
  'anthropic/claude-3-5-haiku': { contextWindow: 200000, maxOutput: 8192 },
  'anthropic/claude-3-opus': { contextWindow: 200000, maxOutput: 4096 },
  'anthropic/claude-3-sonnet': { contextWindow: 200000, maxOutput: 4096 },
  'anthropic/claude-3-haiku': { contextWindow: 200000, maxOutput: 4096 },
  // Google
  'google/gemini-1.5-pro': { contextWindow: 2000000, maxOutput: 8192 },
  'google/gemini-1.5-flash': { contextWindow: 1000000, maxOutput: 8192 },
  'google/gemini-2.0-flash': { contextWindow: 1000000, maxOutput: 8192 },
  // OpenRouter common ids
  'openrouter/auto': { contextWindow: 128000, maxOutput: 16384 },
  // Meta / open
  'meta-llama/llama-3.1-70b-instruct': { contextWindow: 131072, maxOutput: 8192 },
  'meta-llama/llama-3.1-8b-instruct': { contextWindow: 131072, maxOutput: 8192 },
  // Mistral
  'mistral/mistral-large': { contextWindow: 128000, maxOutput: 8192 },
  'mistral/mistral-small': { contextWindow: 32768, maxOutput: 8192 },
  // DeepSeek
  'deepseek/deepseek-chat': { contextWindow: 65536, maxOutput: 8192 },
  'deepseek/deepseek-coder': { contextWindow: 65536, maxOutput: 8192 },
  // Qwen
  'qwen/qwen-2.5-72b-instruct': { contextWindow: 131072, maxOutput: 8192 },
  // Groq
  'groq/llama-3.1-70b-versatile': { contextWindow: 131072, maxOutput: 8192 },
  'groq/llama-3.1-8b-instant': { contextWindow: 131072, maxOutput: 8192 },
};

// Conservative fallback when the exact model is unknown.
const CONSERVATIVE_FALLBACK = { contextWindow: 32000, maxOutput: 4096 };

function normalizeId(model: string): string {
  return model.trim().toLowerCase();
}

export class ModelMetadataRegistry {
  // User-supplied overrides: key = normalized id -> metadata
  private overrides = new Map<string, ModelMetadata>();

  /** Register a user override for a model's limits. */
  setUserOverride(model: string, contextWindow: number, maxOutput: number): void {
    const id = normalizeId(model);
    this.overrides.set(id, {
      id,
      provider: id.split('/')[0] ?? 'custom',
      contextWindow,
      maxOutput,
      source: 'user',
    });
  }

  /** Resolve metadata for a model id, honoring user overrides, then known table, then fallback. */
  resolve(model: string, provider?: string): ModelMetadata {
    const id = normalizeId(model);

    const override = this.overrides.get(id);
    if (override) return override;

    // Try provider-qualified id first, then bare id
    const keysToTry = provider ? [`${provider}/${id}`, id] : [id];
    for (const key of keysToTry) {
      const known = KNOWN_MODELS[key];
      if (known) {
        return { id: key, provider: provider ?? key.split('/')[0], ...known, source: 'known' };
      }
    }

    return {
      id,
      provider: provider ?? id.split('/')[0] ?? 'unknown',
      ...CONSERVATIVE_FALLBACK,
      source: 'estimated',
    };
  }

  /** Whether we have a precise (non-fallback) limit for this model. */
  isKnown(model: string, provider?: string): boolean {
    return this.resolve(model, provider).source !== 'estimated';
  }

  list(): ModelMetadata[] {
    return Array.from(this.overrides.values());
  }
}

export const modelMetadata = new ModelMetadataRegistry();
export default modelMetadata;