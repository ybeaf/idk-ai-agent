import { ModelInfo, ModelCapabilities, ModelRoute, ModelProvider, ModelRouterConfig } from './modelTypes.js';
import { ProviderRegistry } from '../providers/providerRegistry.js';
import type { ProviderConfig } from '../core/provider-interface.js';

export class ModelRouter {
  private config: ModelRouterConfig;
  private providerRegistry: ProviderRegistry;
  private modelCache = new Map<string, ModelInfo[]>();

  constructor(config: ModelRouterConfig, providerRegistry?: ProviderRegistry) {
    this.config = config;
    this.providerRegistry = providerRegistry || new ProviderRegistry();
  }

  getConfig(): ModelRouterConfig {
    return { ...this.config };
  }

  // Получение списка доступных моделей для провайдера
  async getProviderModels(provider: string): Promise<ModelInfo[]> {
    const cacheKey = `provider:${provider}`;
    if (this.modelCache.has(cacheKey)) {
      return this.modelCache.get(cacheKey) ?? [];
    }

    let models: ModelInfo[];

    try {
      const provConfig = { id: provider, name: provider, apiKey: 'default-key', baseUrl: 'https://openrouter.ai/api/v1', model: 'gpt-4o-mini' };
      const prov = this.providerRegistry.createProvider('openrouter', provConfig);
      models = await this.fetchModelsFromProvider(provider);
    } catch (error) {
      console.warn(`Could not fetch models from ${provider}:`, error);
      models = this.getFallbackModels(provider);
    }

    this.modelCache.set(cacheKey, models);
    return models;
  }

  // Fetch models from an actual provider instance
  async fetchModelsFromProvider(provider: string): Promise<ModelInfo[]> {
    // Placeholder: returns empty array; real impl would query provider API
    return [];
  }

  // Return fallback models for a provider when fetching fails
  getFallbackModels(provider: string): ModelInfo[] {
    const defaults: Record<string, ModelInfo[]> = {
      openrouter: [],
      github: [],
    };
    return defaults[provider] || [];
  }

  // Автоматический роутинг запроса
  routeRequest(requestType: ModelRoute['type'], context: { tokenCount: number; hasContext: boolean; isComplex: boolean }): ModelRoute {
    let model: string;
    let reason: string;
    let confidence: number;

    // Базовый выбор модели
    const mainModel = this.config.mainModel || 'gpt-4o-mini';

    switch (requestType) {
      case 'simple':
        model = this.config.fastModel || mainModel;
        reason = 'Simple request - using fast model';
        confidence = 0.95;
        break;

      case 'complex':
        model = mainModel;
        reason = 'Complex request - using main model for deep analysis';
        confidence = 0.9;
        break;

      case 'planning':
        model = this.config.planningModel || mainModel;
        reason = 'Planning complex task - using planning model';
        confidence = 0.88;
        break;

      case 'compaction':
        model = this.config.compactionModel || mainModel;
        reason = 'Context compaction - using compaction model';
        confidence = 0.85;
        break;

      case 'vision':
        model = this.config.visionModel || mainModel;
        reason = 'Vision request - using vision model';
        confidence = 0.92;
        break;

      case 'embedding':
        model = this.config.embeddingModel || 'text-embedding-3-small';
        reason = 'Embedding request - using embedding model';
        confidence = 0.96;
        break;

      default:
        model = mainModel;
        reason = 'Unknown request type - using default model';
        confidence = 0.5;
    }

    // Проверка бюджета контекста
    if (context.tokenCount > 80000 && requestType !== 'compaction') {
      // Снижаем уверенность при переполнении контекста
      confidence *= 0.8;
    }

    return {
      type: requestType,
      model,
      reason,
      confidence,
    };
  }

  // Route with budget awareness
  routeWithBudget(requestType: ModelRoute['type'], context: { tokenCount: number; hasContext: boolean; isComplex: boolean }, budget: { inputBudget: number; outputBudget: number; maxContext: number; reservedOutput: number }): ModelRoute {
    const baseRoute = this.routeRequest(requestType, context);

    // Проверяем, помещается ли запрос в бюджет
    const effectiveMaxContext = context.hasContext ? budget.maxContext : 0;
    if (context.tokenCount > effectiveMaxContext) {
      // Требуется компрессия
      return {
        ...baseRoute,
        type: 'compaction',
        model: this.config.compactionModel || 'gpt-4o-mini',
        reason: 'Context too large - triggering compaction before routing',
        confidence: baseRoute.confidence * 0.7,
      };
    }

    return baseRoute;
  }

  // Обновление списка моделей (force refresh)
  async refreshModels(): Promise<void> {
    this.modelCache.clear();
  }

  // Получение модели для конкретного типа задачи
  getModelForType(type: ModelRoute['type']): string {
    const models: Record<ModelRoute['type'], string> = {
      simple: this.config.fastModel || 'gpt-4o-mini',
      complex: this.config.mainModel || 'gpt-4o-mini',
      planning: this.config.planningModel || 'gpt-4o-mini',
      compaction: this.config.compactionModel || 'gpt-4o-mini',
      vision: this.config.visionModel || 'gpt-4o-mini',
      embedding: 'text-embedding-3-small',
    };

    return models[type] || this.config.mainModel || 'gpt-4o-mini';
  }

  // Проверка возможности использования vision для модели
  canUseVision(model: string): boolean {
    const visionModels = ['gpt-4o', 'gpt-4-vision', 'claude-3-opus-20240229', 'gemini-1.5-pro'];
    return visionModels.some(vm => model.toLowerCase().includes(vm.toLowerCase()));
  }

  // Проверка возможности использования инструментов
  canUseTools(model: string): boolean {
    const toolModels = ['gpt-4o', 'gpt-4o-mini', 'claude-3-5-sonnet', 'gemini-1.5-pro'];
    return toolModels.some(tm => model.toLowerCase().includes(tm.toLowerCase()));
  }
}
