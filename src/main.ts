import App from './App.svelte';
import type { AgentConfig, Message } from './models/types.js';
import { AgentEngine } from './core/agent-engine.js';

// Load default configuration
const defaultConfig: AgentConfig = {
  providers: {
    openrouter: {
      id: 'openrouter',
      name: 'OpenRouter',
      apiKey: 'demo-key',
      baseUrl: 'https://openrouter.ai/api/v1',
      model: 'gpt-4o-mini',
      enabled: true,
    },
  },
  tokenBudget: {
    inputBudget: 100000,
    outputBudget: 16000,
    maxContextTokens: 128000,
    reservedOutputTokens: 4000,
  },
  mode: {
    name: 'BALANCED',
    maxInputTokens: 100000,
    maxOutputTokens: 16000,
    compressionThreshold: 0.8,
  },
  workspace: {
    path: '.',
    excludedDirs: [],
    active: true,
  },
  theme: 'dark',
  streamEnabled: true,
};

async function main() {
  // Initialize agent engine
  const agent = new AgentEngine(defaultConfig);
  
  // Simulate initial context (empty for now)
  const initialContext: Message[] = [];
  
  // In a real app, we'd connect to UI and handle user input
  console.log('Ultra-Lightweight AI Agent initialized successfully!');
  console.log('Agent Engine ready for tasks.');
}

main().catch(console.error);

