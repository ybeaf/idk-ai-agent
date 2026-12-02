# Stage 6 — Providers Expansion (Stage 7: MCP) — IN PROGRESS

## ✅ Verified so far
- `npx tsc --noEmit` → 0 errors ✅
- `npm run build` → OK ✅
- `testFull.js` all modules pass ✅
- `testStage3.ts` passes ✅

## Planned for Stage 6
1. **New provider adapters** for:
   - Groq, Cerebras, Mistral, xAI, DeepSeek, Together AI, Fireworks AI, Hugging Face Inference, Azure OpenAI, Amazon Bedrock, GitHub Models, Z.ai/GLM, Qwen, Ollama, LM Studio, llama.cpp server, LocalAI.
2. **Custom Provider** support (name, endpoint, apiKey, model, maxContext, etc.).
3. **Local models** via Ollama/LM Studio/server endpoints.
4. **Model Router** auto-selection by task type (main/fast/planning/compaction/vision/embedding).
5. **Fallback models** per provider.

## Next steps after verification
- Add new adapter files under `src/providers/`.
- Update `ProviderRegistry.getOrCreate/getDefault/listAvailable/getCombinedBudget`.
- Wire `fetchModelsFromProvider()` and `createProvider` into ModelRouter.
- Ensure no remaining "implements LLMModel" typos.

> **Переходи к следующему этапу?**

@315@