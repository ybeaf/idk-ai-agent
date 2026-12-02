import type { Message, TokenBudget } from '../models/types.ts';
import { tokenFirewall } from './tokenFirewall.ts';

export interface BudgetCheck {
  allowed: boolean;
  reason: string;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  totalTokens: number;
  remainingBudget: number;
}

export class TokenBudgetManager {
  private budget: TokenBudget;
  private usageHistory: Array<{ timestamp: number; input: number; output: number }> = [];

  constructor(budget: TokenBudget) {
    this.budget = budget;
  }

  updateBudget(budget: Partial<TokenBudget>): void {
    this.budget = { ...this.budget, ...budget };
  }

  getBudget(): TokenBudget {
    return { ...this.budget };
  }

  checkRequest(messages: Message[], model?: string): BudgetCheck {
    const estimatedInputTokens = tokenFirewall.countContextTokens(messages, model);
    const estimatedOutputTokens = this.budget.reservedOutputTokens;
    const totalTokens = estimatedInputTokens + estimatedOutputTokens;
    const maxEffective = this.budget.maxContextTokens;

    const allowed = totalTokens <= maxEffective;
    return {
      allowed,
      reason: allowed
        ? 'Within budget'
        : `Context size ${totalTokens} exceeds maxContextTokens ${maxEffective}`,
      estimatedInputTokens,
      estimatedOutputTokens,
      totalTokens,
      remainingBudget: Math.max(0, maxEffective - totalTokens),
    };
  }

  recordUsage(inputTokens: number, outputTokens: number): void {
    this.usageHistory.push({
      timestamp: Date.now(),
      input: inputTokens,
      output: outputTokens,
    });
    // Keep only last 100 records to minimize memory
    if (this.usageHistory.length > 100) {
      this.usageHistory = this.usageHistory.slice(-100);
    }
  }

  getTotalUsage(): { input: number; output: number } {
    let input = 0;
    let output = 0;
    for (const usage of this.usageHistory) {
      input += usage.input;
      output += usage.output;
    }
    return { input, output };
  }

  getUsageHistory(): Array<{ timestamp: number; input: number; output: number }> {
    return [...this.usageHistory];
  }

  resetUsage(): void {
    this.usageHistory = [];
  }

  getContextLoad(messages: Message[], model?: string): {
    used: number;
    max: number;
    percentage: number;
    remaining: number;
  } {
    const used = tokenFirewall.countContextTokens(messages, model);
    const max = this.budget.maxContextTokens;
    return {
      used,
      max,
      percentage: max > 0 ? (used / max) * 100 : 0,
      remaining: Math.max(0, max - used),
    };
  }
}

export default TokenBudgetManager;

