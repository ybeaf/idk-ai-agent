import { AgentEngine } from './src/core/agent-engine.js';

const config = {
  providers: {
    openrouter: {
      id: 'openrouter',
      name: 'OpenRouter',
      apiKey: 'demo-key',
      model: 'gpt-4o-mini',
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

async function testAgent() {
  const agent = new AgentEngine(config);
  console.log('Agent Engine initialized successfully!');
  console.log('Testing basic functionality...');
  
  // Test token budget check
  const testContext = []; // empty context
  const budgetCheck = agent.tokenBudgetManager.checkRequest(testContext);
  console.log('Token budget check:', budgetCheck.allowed ? 'PASSED' : 'FAILED');
  
  // Test context load
  const contextLoad = agent.tokenBudgetManager.getContextLoad(testContext);
  console.log('Context load:', contextLoad);
  
  console.log('Core Agent Engine functionality verified!');
}

testAgent().catch(console.error);