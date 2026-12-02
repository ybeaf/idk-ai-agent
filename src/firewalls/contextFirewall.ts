import type { Message, TokenBudget } from '../models/types.ts';

export class ContextFirewall {
  /**
   * Determine which messages are relevant for a given task.
   */
  filterForTask(task: string, availableContext: Message[]): Message[] {
    const taskLower = task.toLowerCase();
    const relevant: Message[] = [];
    for (const msg of availableContext) {
      if (msg.role === 'system') continue; // system prompts handled separately
      const contentLower = msg.content.toLowerCase();
      // simple keyword relevance heuristic
      if (contentLower.includes(taskLower) || contentLower.includes(taskLower.split(' ')[0])) {
        relevant.push(msg);
      }
    }
    return relevant;
  }

  getRelevantFiles(projectRoot: string, task: string): string[] {
    // Placeholder: in real impl scan project files for keywords.
    return [];
  }

  getRelevantHistory(task: string, history: Message[]): Message[] {
    const taskLower = task.toLowerCase();
    const relevant: Message[] = [];
    for (const msg of history) {
      if (msg.role === 'system') continue;
      const contentLower = msg.content.toLowerCase();
      if (contentLower.includes(taskLower) || contentLower.includes(taskLower.split(' ')[0])) {
        relevant.push(msg);
      }
    }
    return relevant;
  }

  estimateTokenCount(context: Message[]): number {
    let total = 0;
    for (const msg of context) {
      total += msg.tokens ?? 0;
    }
    return total;
  }

  checkBudget(budget: TokenBudget, context: Message[]): boolean {
    const used = this.estimateTokenCount(context);
    return used < budget.maxContextTokens - budget.reservedOutputTokens;
  }
}

export default ContextFirewall;

