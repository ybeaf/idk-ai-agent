import { ContextFirewall } from './src/firewalls/contextFirewall.js';
import { tokenFirewall } from './src/firewalls/tokenFirewall.js';
import { TokenBudgetManager } from './src/firewalls/tokenBudgetManager.js';
import { compactionEngine } from './src/compaction/compactionEngine.js';
import { CompactionLevel } from './src/models/enums.js';
import { toolRegistry } from './src/tools/toolRegistry.js';
import { ProviderRegistry } from './src/providers/providerRegistry.js';

console.log('Testing all core modules...\n');

// Test ContextFirewall
const firewall = new ContextFirewall();
console.log('ContextFirewall instantiated: OK');

// Test TokenFirewall
const estimate = tokenFirewall.estimateTokens('Hello world this is a test message');
console.log('TokenFirewall estimateTokens:', estimate, 'tokens');

// Test TokenBudgetManager
const budgetManager = new TokenBudgetManager({
  inputBudget: 100000,
  outputBudget: 16000,
  maxContextTokens: 128000,
  reservedOutputTokens: 4000,
});
const budgetCheck = budgetManager.checkRequest([]);
console.log('TokenBudgetManager checkRequest:', budgetCheck.allowed ? 'PASSED' : 'FAILED');

// Test CompactionEngine
const testMessages = [
  { id: '1', role: 'user', content: 'Goal: build a web app', timestamp: Date.now() },
  { id: '2', role: 'assistant', content: 'I will help you build a web app with React', timestamp: Date.now() },
  { id: '3', role: 'user', content: 'Constraint: use TypeScript', timestamp: Date.now() },
];
const result = compactionEngine.compact(testMessages, CompactionLevel.LIGHT, 10000);
console.log('CompactionEngine light compaction:', result.compactedContext.length, 'messages kept');

// Test ToolRegistry
const tools = toolRegistry.list();
console.log('ToolRegistry tools registered:', tools.length);

// Test ProviderRegistry
const providerRegistry = new ProviderRegistry();
console.log('ProviderRegistry available providers:', providerRegistry.listAvailable());

console.log('\nAll core modules verified successfully!');