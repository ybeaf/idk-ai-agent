import type { LLMProvider, ProviderConfig, ProviderFactory } from '../core/provider-interface.ts';
import { OpenRouterProvider } from './openrouterAdapter.ts';
import type { TokenBudget } from '../models/types.ts';

export class ProviderRegistry {
  private factories = new Map<string, ProviderFactory>();
  private instances = new Map<string, LLMProvider>();
  private defaultProviderId: string | null = null;

  constructor() {
    this.register({
      providerId: 'openrouter',
      create: (config: ProviderConfig) => new OpenRouterProvider(config),
    });
    this.defaultProviderId = 'openrouter';
  }

  register(factory: ProviderFactory): void {
    this.factories.set(factory.providerId, factory);
  }

  createProvider(id: string, config: ProviderConfig): LLMProvider {
    const factory = this.factories.get(id);
    if (!factory) {
      throw new Error(`Unknown provider: ${id}`);
    }
    const instance = factory.create(config);
    this.instances.set(id, instance);
    return instance;
  }

  getProvider(id: string): LLMProvider | undefined {
    return this.instances.get(id);
  }

  getOrCreate(id: string, config: ProviderConfig): LLMProvider {
    let provider = this.instances.get(id);
    if (!provider) {
      provider = this.createProvider(id, config);
    }
    return provider;
  }

  setDefault(id: string): void {
    if (this.factories.has(id)) {
      this.defaultProviderId = id;
    }
  }

  getDefault(): LLMProvider | null {
    if (!this.defaultProviderId) return null;
    return this.instances.get(this.defaultProviderId) ?? null;
  }

  listAvailable(): string[] {
    return Array.from(this.factories.keys());
  }

  listActive(): string[] {
    return Array.from(this.instances.keys());
  }

  getCombinedBudget(): TokenBudget {
    let maxContext = 0;
    let maxInput = 0;
    let maxOutput = 0;
    let reservedOutput = 0;
    for (const provider of this.instances.values()) {
      const budget = provider.getBudget();
      maxContext = Math.max(maxContext, budget.maxContextTokens);
      maxInput = Math.max(maxInput, budget.inputBudget);
      maxOutput = Math.max(maxOutput, budget.outputBudget);
      reservedOutput = Math.max(reservedOutput, budget.reservedOutputTokens);
    }
    return {
      inputBudget: maxInput,
      outputBudget: maxOutput,
      maxContextTokens: maxContext,
      reservedOutputTokens: reservedOutput,
    };
  }

  destroy(id: string): void {
    this.instances.delete(id);
  }

  destroyAll(): void {
    this.instances.clear();
  }
}

export const providerRegistry = new ProviderRegistry();