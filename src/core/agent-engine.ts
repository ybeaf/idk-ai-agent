import type { Message, AgentConfig } from '../models/types.ts';
import type { LLMProvider } from '../core/provider-interface.ts';
import { compactionEngine } from '../compaction/compactionEngine.ts';
import { CompactionLevel } from '../models/enums.ts';
import { tokenFirewall } from '../firewalls/tokenFirewall.ts';
import { TokenBudgetManager } from '../firewalls/tokenBudgetManager.ts';
import { ContextFirewall } from '../firewalls/contextFirewall.ts';
import { ProviderRegistry } from '../providers/providerRegistry.ts';
import { toolRegistry } from '../tools/toolRegistry.ts';
import { modelMetadata } from '../models/modelMetadata.ts';

export class AgentEngine {
  private providerRegistry = new ProviderRegistry();
  private contextFirewall = new ContextFirewall();
  private tokenBudgetManager: TokenBudgetManager;
  private currentSessionId: string;

  constructor(config: AgentConfig) {
    this.tokenBudgetManager = new TokenBudgetManager(config.tokenBudget);
    this.currentSessionId = `session-${Date.now()}`;
    this.setupProviderRegistry(config.providers);
  }

  private setupProviderRegistry(providers: Record<string, any>): void {
    for (const [id] of Object.entries(providers)) {
      this.providerRegistry.register({
        providerId: id,
        create: (configObj) => this.createProviderInstance(id, configObj),
      });
    }
  }

  private createProviderInstance(id: string, config: any): LLMProvider {
    if (id === 'openrouter') {
      const { OpenRouterProvider } = require('../providers/openrouterAdapter.ts');
      return new OpenRouterProvider(config);
    }
    throw new Error(`Unknown provider: ${id}`);
  }

  /** Resolve the effective context limit for a model using metadata, or fall back to budget. */
  private getEffectiveContextLimit(model: string): number {
    const meta = modelMetadata.resolve(model, 'openrouter');
    if (meta.source !== 'estimated') return meta.contextWindow;
    return this.tokenBudgetManager.getBudget().maxContextTokens;
  }

  /** Determine compaction level from token count vs. effective limit (threshold based). */
  determineCompactionLevel(context: Message[], model = 'gpt-4o-mini'): CompactionLevel {
    const tokenCount = tokenFirewall.countContextTokens(context);
    const limit = this.getEffectiveContextLimit(model);
    if (limit <= 0) return CompactionLevel.LIGHT;
    const ratio = tokenCount / limit;
    if (ratio > 0.85) return CompactionLevel.DEEP;
    if (ratio > 0.6) return CompactionLevel.STRUCTURED;
    return CompactionLevel.LIGHT;
  }

  async executeTask(userRequest: string, context: Message[], model = 'gpt-4o-mini'): Promise<string> {
    const startTime = Date.now();

    const budgetCheck = this.tokenBudgetManager.checkRequest(context, model);
    if (!budgetCheck.allowed) {
      return `Token budget exceeded: ${budgetCheck.reason}`;
    }

    const relevantContext = this.contextFirewall.filterForTask(userRequest, context);
    const relevantHistory = this.contextFirewall.getRelevantHistory(userRequest, context);
    let combinedContext = [...relevantContext, ...relevantHistory];

    // Threshold-based compaction: compact before we hit the ceiling, not only at 0 remaining.
    const load = this.tokenBudgetManager.getContextLoad(combinedContext, model);
    const threshold = 0.8; // compact at 80% load
    if (load.percentage >= threshold * 100) {
      const level = this.determineCompactionLevel(combinedContext, model);
      const result = compactionEngine.compact(
        combinedContext,
        level,
        Math.floor(this.tokenBudgetManager.getBudget().maxContextTokens * 0.5),
        userRequest,
        this.currentSessionId
      );
      combinedContext = result.compactedContext;
      console.log(`Compacted context to ${combinedContext.length} messages (level=${result.level})`);
    }

    const provider = this.providerRegistry.getOrCreate('openrouter', {
      id: 'openrouter',
      name: 'OpenRouter',
      apiKey: 'demo-key',
      model,
    });

    let responseText = '';
    let inputTokens = 0;
    let outputTokens = 0;

    try {
      const messagesForProvider: Message[] = combinedContext.map((msg, idx) => ({
        id: msg.id ?? `msg-${idx}`,
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp ?? Date.now(),
      }));

      const generator = provider.chat(messagesForProvider, {
        temperature: 0.7,
        maxTokens: 2048,
        tools: Array.from(toolRegistry.listByPermission('always_allow')).map((t: any) => ({
          name: t.name,
          description: t.description,
          parameters: {},
        })),
      });

      for await (const chunk of generator) {
        if (chunk.type === 'text') {
          responseText += chunk.content;
        } else if (chunk.type === 'done') {
          outputTokens = chunk.usage?.outputTokens ?? 0;
          inputTokens = chunk.usage?.inputTokens ?? 0;
        } else if (chunk.type === 'error') {
          return `Error: ${chunk.error}`;
        }
      }
    } catch (err) {
      return `Execution failed: ${(err as Error).message}`;
    }

    this.tokenBudgetManager.recordUsage(inputTokens, outputTokens);
    console.log(`Task completed in ${Date.now() - startTime}ms`);
    return responseText;
  }
}

export default AgentEngine;