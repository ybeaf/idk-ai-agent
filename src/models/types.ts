// Core types shared across all modules

export interface Message {
  id: string;
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  timestamp: number;
  tokens?: number;
  metadata?: Record<string, unknown>;
}

export interface TokenBudget {
  inputBudget: number;
  outputBudget: number;
  maxContextTokens: number;
  reservedOutputTokens: number;
}

export interface AgentMode {
  name: 'LITE' | 'BALANCED' | 'MAX';
  maxInputTokens: number;
  maxOutputTokens: number;
  compressionThreshold: number;
}

export interface WorkspaceConfig {
  path: string;
  excludedDirs: string[];
  active: boolean;
}

export interface ProviderConfig {
  id: string;
  name: string;
  apiKey: string;
  baseUrl?: string;
  model: string;
  enabled?: boolean;
}

export interface AppConfig {
  providers: Record<string, ProviderConfig>;
  tokenBudget: TokenBudget;
  mode: AgentMode;
  workspace?: WorkspaceConfig;
  theme: string;
  streamEnabled: boolean;
}

export interface AgentConfig extends AppConfig {}