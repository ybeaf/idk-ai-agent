import { modelMetadata } from './src/models/modelMetadata.ts';
import { taskStateStore } from './src/compaction/taskStateStore.ts';
import { compactionEngine } from './src/compaction/compactionEngine.ts';
import { CompactionLevel } from './src/models/enums.ts';
import { TokenBudgetManager } from './src/firewalls/tokenBudgetManager.ts';
import { ContextFirewall } from './src/firewalls/contextFirewall.ts';
import { AgentEngine } from './src/core/agent-engine.ts';

// Test 1: Model metadata lookup
console.log('=== Test 1: Model Metadata Lookup ===');
const meta = modelMetadata.resolve('gpt-4o-mini');
console.log('✓ GPT-4o-mini metadata:', meta);

// Test 2: Create budget manager with model-aware limits
const budget = new TokenBudgetManager({
  inputBudget: 100000,
  outputBudget: 16000,
  maxContextTokens: meta.contextWindow, // use actual model limit
  reservedOutputTokens: 4000,
});
console.log('✓ Budget with model-aware limits:', budget.getBudget());

// Test 3: Simulate long context filling up to threshold
console.log('=== Test 2: Threshold-Based Compaction ===');
const contextFirewall = new ContextFirewall();
const agentEngine = new AgentEngine({
  tokenBudget: budget,
  providers: {
    openrouter: {
      id: 'openrouter',
      name: 'OpenRouter',
      apiKey: 'demo-key',
      model: 'gpt-4o-mini',
    },
  },
  mode: {
    name: 'BALANCED',
    maxInputTokens: 100000,
    maxOutputTokens: 16000,
    compressionThreshold: 0.8, // 80% of budget
  },
  workspace: {
    path: '.',
    excludedDirs: [],
    active: true,
  },
  theme: 'dark',
  streamEnabled: true,
});

// Create 50 messages (approx 1000 tokens each)
const messages: any[] = [];
for (let i = 0; i < 50; i++) {
  messages.push({
    id: `msg-${i}`,
    role: i % 2 === 0 ? 'user' : 'assistant',
    content: `Message ${i} - This is a long message with many tokens. ` + 'x'.repeat(500),
    timestamp: Date.now() + i * 1000,
    tokens: 1000,
  });
}

// Test 3a: Check token count
const tokenCount = contextFirewall.estimateTokenCount(messages);
console.log('Token count:', tokenCount);
console.log('Budget remaining:', budget.getBudget().maxContextTokens - tokenCount);

const compactionLevel = agentEngine.determineCompactionLevel(messages);
console.log('Determined compaction level:', compactionLevel);

// Test 3b: Full execution with compaction
const compactionResult = compactionEngine.compact(
  messages,
  compactionLevel,
  10000, // max tokens for compaction
  'Build a web app with TypeScript',
  'session-test-1'
);
console.log('✓ Light compaction result:', {
  level: compactionResult.level,
  kept: compactionResult.compactedContext.length,
  lost: compactionResult.lostImportant,
  summary: compactionResult.summary,
  taskState: {
    currentGoal: compactionResult.taskState.currentGoal,
    constraints: compactionResult.taskState.constraints,
    pendingTasks: compactionResult.taskState.pendingTasks,
    criticalInformation: compactionResult.taskState.criticalInformation,
  },
});

// Test 4: Verify loss control
const report = compactionEngine.verifyLoss(
  compactionResult.taskState,
  // Simulate "new" state (simplified for test)
  {
    currentGoal: 'Build a web app with TypeScript',
    constraints: ['use TypeScript'],
    importantDecisions: ['Use React'],
    completedTasks: ['Set up project'],
    pendingTasks: ['Install dependencies'],
    projectContext: 'Web app project',
    relevantFiles: ['src/App.svelte'],
    toolResults: ['API response: OK'],
    errors: [],
    knownIssues: [],
    nextSteps: ['Implement login'],
    criticalInformation: ['Critical API key needed'],
  }
);
console.log('✓ Loss verification:', report.lost ? 'FOUND LOSS' : 'NO LOSS DETECTED');
if (report.lost) console.log('  Lost items:', report.lostItems);

// Test 5: Restore from TaskState
console.log('=== Test 5: Context Restoration ===');
const restored = compactionEngine.restoreContext(
  'session-test-1',
  [{ id: 'msg-0', role: 'user', content: 'Build a web app', timestamp: Date.now() }],
  5000
);
console.log('✓ Restored context length:', restored ? restored.length : 'NONE');
if (restored) console.log('  First message role:', restored[0].role);