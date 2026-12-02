export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
  contextWindow: number;
  maxOutput: number;
  pricing?: { input: number; output: number };
  capabilities: ModelCapabilities;
  available: boolean;
  deprecated?: boolean;
}

export interface ModelCapabilities {
  streaming: boolean;
  tools: boolean;
  vision: boolean;
  jsonMode: boolean;
  systemPrompt: boolean;
  maxContextWindow?: number;
}

export interface ModelRouterConfig {
  mainModel: string;
  fastModel?: string;
  planningModel?: string;
  compactionModel?: string;
  visionModel?: string;
  embeddingModel?: string;
  autoMode: boolean;
  fallbackModels: string[];
}

export interface ModelRoute {
  type: 'simple' | 'complex' | 'planning' | 'compaction' | 'vision' | 'embedding';
  model: string;
  reason: string;
  confidence: number;
}

export type ModelProvider = 'openai' | 'anthropic' | 'google' | 'openrouter' | 'groq' | 'cerebras' | 'mistral' | 'xai' | 'deepseek' | 'together' | 'fireworks' | 'huggingface' | 'azure' | 'bedrock' | 'github' | 'zai' | 'qwen' | 'ollama' | 'lmstudio' | 'llamacpp' | 'localai' | 'custom';

export interface ModelProviderConfig {
  provider: ModelProvider;
  apiKey?: string;
  baseUrl?: string;
  organization?: string;
  project?: string;
  region?: string;
  model?: string;
  maxContext?: number;
  maxOutput?: number;
  rateLimit?: { requests: number; tokens: number; period: 'minute' | 'hour' | 'day' };
  extra?: Record<string, unknown>;
}