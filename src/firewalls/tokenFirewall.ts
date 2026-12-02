import type { Message, TokenBudget } from '../models/types.ts';

export class TokenFirewall {
  private tokenizer: Map<string, (text: string) => number> = new Map();

  registerTokenizer(model: string, fn: (text: string) => number): void {
    this.tokenizer.set(model, fn);
  }

  estimateTokens(text: string, model?: string): number {
    if (model && this.tokenizer.has(model)) {
      return this.tokenizer.get(model)!(text);
    }
    // conservative fallback: ~4 chars per token
    return Math.ceil(text.length / 4);
  }

  countMessageTokens(message: Message, model?: string): number {
    const text = typeof message.content === 'string' ? message.content : '';
    return this.estimateTokens(text, model);
  }

  countContextTokens(messages: Message[], model?: string): number {
    let total = 0;
    for (const msg of messages) {
      total += this.countMessageTokens(msg, model);
    }
    return total;
  }

  checkBudget(budget: TokenBudget, messages: Message[], model?: string): {
    withinBudget: boolean;
    usedInputTokens: number;
    remainingInputTokens: number;
    outputBudget: number;
  } {
    const usedInputTokens = this.countContextTokens(messages, model);
    const availableInput = Math.max(0, budget.inputBudget - budget.reservedOutputTokens - usedInputTokens);
    return {
      withinBudget: usedInputTokens < budget.inputBudget - budget.reservedOutputTokens,
      usedInputTokens,
      remainingInputTokens: availableInput,
      outputBudget: budget.outputBudget,
    };
  }

  trimIfNeeded(messages: Message[], maxTokens: number, model?: string): Message[] {
    const total = this.countContextTokens(messages, model);
    if (total <= maxTokens) return messages;

    const result: Message[] = [];
    let current = 0;
    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i];
      const tokens = this.countMessageTokens(msg, model);
      if (current + tokens > maxTokens) break;
      result.unshift(msg);
      current += tokens;
    }
    return result;
  }

  removeDuplicates(messages: Message[]): Message[] {
    const seen = new Set<string>();
    return messages.filter((msg) => {
      const key = `${msg.role}:${msg.content.slice(0, 200)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  prioritizeRecents(messages: Message[], keep: number): Message[] {
    if (messages.length <= keep) return messages;
    // Keep system messages + most recent `keep` non-system messages
    const system = messages.filter((m) => m.role === 'system');
    const others = messages.filter((m) => m.role !== 'system');
    return [...system, ...others.slice(-keep)];
  }
}

export const tokenFirewall = new TokenFirewall();
export default TokenFirewall;

