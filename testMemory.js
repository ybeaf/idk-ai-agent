import { memoryStore } from './src/memory/memoryStore.js';
import { MemoryCategory } from './src/memory/types.js';

const entry = memoryStore.add({
  category: MemoryCategory.TASK,
  content: 'Build MCP integration',
  source: 'test',
  tags: ['task', 'mcp'],
});

const result = memoryStore.query({ category: MemoryCategory.TASK });
console.log('Memory store query result:', result.entries.length, 'entries');
console.log('Memory store size:', memoryStore.size());

if (result.entries.length > 0 && result.entries[0].content === 'Build MCP integration') {
  console.log('✅ Memory system working!');
  process.exit(0);
} else {
  console.log('❌ Memory system failed');
  process.exit(1);
}