# Ultra-Lightweight AI Agent — Architecture Document (Stage 0)

## 1. Environment Analysis

- **Working directory:** `C:\Users\slawezzz\Documents\AI AGENT` (empty, fresh project)
- **Node.js:** v22.23.4 (npm 10.9.9)
- **Rust/cargo:** Not installed — Tauri not immediately available without Rust setup
- **Python:** Not checked explicitly, not available by default
- **Electron:** Not installed; explicitly discouraged per spec
- **Package managers:** Only npm available (pnpm/bun/yarn not installed)
- **Platform:** Windows (primary), future Linux/macOS porting required
- **Goal:** Independent desktop AI agent, maximal resource efficiency

## 2. Technology Stack Analysis & Recommendations

### 2.1 Ideal Stack (Tauri + Rust)
- **Pros:** Minimal RAM/CPU usage, small binary size (~2-5 MB), native Windows feel, WebView2 backend, cross-platform potential (Windows → Linux/macOS), Rust-level performance
- **Cons:** Requires Rust toolchain installation, longer initial setup time, compile-edit cycle
- **Verdict:** Recommended as the **long-term target**; architecture designed to be Tauri-migrateable

### 2.2 Practical Stack for Stage 1 (Node.js + TypeScript)
- **Pros:** Immediately usable with existing Node.js installation, fast iteration, rich npm ecosystem for AI/HTTP/file tools, Svelte 5 + Vite for frontend, easy packaging with `pkg` or `nexe`
- **Cons:** Larger runtime footprint than Tauri, JavaScript garbage collection overhead, but still lightweight compared to Electron
- **Verdict:** **Recommended for Stages 1–3** (Foundation MVP), with migration path to Tauri

### 2.3 Alternative: NeutralinoJS
- **Pros:** Truly lightweight Node.js-based desktop runtime, single binary, minimal footprint
- **Cons:** Smaller ecosystem, less community support
- **Verdict:** Viable alternative if Node + Svelte approach proves insufficient

### 2.4 Recommended Stack Decision
> **Proceed with Node.js + TypeScript + Svelte 5 for Stages 1–3.** Architecture will be designed with Tauri migration in mind (all core modules runtime-agnostic). Rust installation will be part of the Stage 4–5 roadmap when the foundation is solid.

**Selected Technologies (Stage 1–3):**
- **Runtime:** Node.js v22 LTS
- **Language:** TypeScript (strict mode)
- **Frontend framework:** Svelte 5 (rune-based, fine-grained reactivity, minimal bundle)
- **Build tool:** Vite (fast, lightweight)
- **Backend/agent core:** TypeScript modules (file system, tools, providers)
- **Database/storage:** SQLite via `better-sqlite3` (native binding, small footprint) — or IndexedDB via `idb` if web-focused
- **Package manager:** Initialize npm workspace; consider migrating to pnpm later
- **Packaging:** `pkg` or `nexe` for single-bin distribution, or Vite build + NeutralinoJS wrapper

## 3. Project Structure

```
C:\Users\slawezzz\Documents\AI AGENT\
├─ .src/                          # Source code (TypeScript)
│  ├─ core/                       # Agent Core (runtime-agnostic)
│  │  ├─ agent-engine.ts          # Core agent logic, intent analysis, planning
│  │  ├─ context-manager.ts       # Context selection, firewalls, compaction
│  │  ├─ provider-interface.ts    # Unified LLM provider adapter
│  │  └─ skill-engine.ts          # Skills discovery, lazy loading
│  ├─ ui/                         # UI layer (Svelte 5)
│  │  ├─ App.svelte               # Main application window
│  │  ├─ ChatView.svelte          # Chat interface
│  │  ├─ Settings.svelte          # Settings panel
│  │  └─ ThemeEditor.svelte       # Theme customization UI
│  ├─ providers/                  # LLM Provider adapters
│  │  ├─ openrouterAdapter.ts
│  │  ├─ anthropicAdapter.ts
│  │  └─ openaiAdapter.ts
│  ├─ firewalls/                  # Context Firewall, Token Firewall
│  │  ├─ contextFirewall.ts
│  │  └─ tokenFirewall.ts
│  ├─ compaction/                 # Context Compaction Engine
│  │  ├─ compactionEngine.ts
│  │  └─ taskState.ts             # Structured task state
│  ├─ tools/                      # Tool registry and runtime
│  │  ├─ toolRegistry.ts
│  │  ├─ filesystem.ts
│  │  ├─ terminal.ts
│  │  └─ gitIntegration.ts
│  ├─ workspace/                  # Workspace Manager
│  │  ├─ workspaceManager.ts
│  │  └─ pathExceptions.ts
│  ├─ memory/                     # Memory System
│  │  ├─ sessionMemory.ts
│  │  ├─ taskMemory.ts
│  │  └─ projectMemory.ts
│  ├─ themes/                     # Theme Engine
│  │  ├─ themePackage.ts          # Theme format parser
│  │  ├─ themeRegistry.ts         # Theme loader/validator
│  │  └─ themeEditor.ts           # Visual theme editor
│  └─ models/                     # Type models and interfaces
│     ├─ types.ts
│     └─ enums.ts
├─ .dist/                         # Distribution/build output
├─ .config/                       # Configuration files
│  ├─ settings.json               # User preferences, API keys (encrypted)
│  ├─ token-budget.json           # Budget limits, mode settings
│  └─ mcpConfig.json              # MCP server configurations
├─ .skills/                       # Skill definitions (loaded lazily)
│  └─ registry.json               # Skill metadata, trigger conditions
├─ .mcp/                          # MCP configurations
│  └─ servers.json                # Local/remote MCP server definitions
├─ package.json                   # Dependencies, scripts
├─ vite.config.ts                 # Vite build configuration
├─ tsconfig.json                  # TypeScript configuration
├─ .env.example                 # Environment variables template
└─ README.md
```

## 4. Module Interfaces (Runtime-Agnostic Design)

### 4.1 Agent Core Interface
```typescript
interface AgentEngine {
  analyzeIntent(request: UserRequest): IntentAnalysis;
  planTask(goal: string, context: ProjectContext): Plan;
  executeStep(step: PlanStep): Promise<StepResult>;
  saveState(): ProjectState;
  restoreState(state: ProjectState): void;
  stop(): void;
}
```

### 4.2 Provider Interface
```typescript
interface LLMProvider {
  id: string;
  name: string;
  capabilities: ProviderCapabilities;
  sendMessage(messages: Message[], options?: { temperature?: number; streaming?: boolean }): AsyncGenerator<StreamChunk>;
  getContextBudget(): BudgetInfo;
  validateConfig(config: ProviderConfig): boolean;
}
```

### 4.3 Context Firewall Interface
```typescript
interface ContextFirewall {
  filterForTask(task: UserRequest, availableContext: ContextSnapshot): FilteredContext;
  getRelevantFiles(task: UserRequest, projectRoot: string): string[];
  getRelevantHistory(task: UserRequest, history: Message[]): Message[];
  estimateTokenCount(context: ContextSnapshot): number;
}
```

### 4.4 Token Firewall Interface
```typescript
interface TokenFirewall {
  checkBudget(request: RequestContext): BudgetCheckResult;
  trimIfNeeded(context: ContextSnapshot, maxInputTokens: number): ContextSnapshot;
  removeDuplicates(context: ContextSnapshot): ContextSnapshot;
  prioritizeRecents(context: ContextSnapshot, keep: number): ContextSnapshot;
}
```

### 4.5 Context Compaction Engine Interface
```typescript
interface ContextCompactionEngine {
  compactionLevel: 'light' | 'structured' | 'deep';
  compact(currentContext: ContextSnapshot): Promise<ContextSnapshot>;
  restoreFromSummary(summary: TaskSummary): ProjectState;
  saveTaskState(state: TaskState): void;
}
```

### 4.6 Skill Engine Interface
```typescript
interface SkillEngine {
  discoverSkills(query: string): SkillMetadata[];
  loadSkillInstructions(skillId: string): Promise<SkillInstructions>;
  isSkillReady(skillId: string): boolean;
  getSkillTriggerConditions(skillId: string): TriggerCondition[];
}
```

### 4.7 Theme Engine Interface
```typescript
interface ThemeEngine {
  loadTheme(themeId: string): Promise<ThemePackage>;
  saveTheme(theme: ThemePackage): string;
  exportTheme(theme: ThemePackage): string;
  getActiveTheme(): ThemePackage;
  setActiveTheme(themeId: string): void;
  validateTheme(theme: ThemePackage): boolean;
}
```

## 5. Development Roadmap (Stages 1–11 Focus)

### Stage 1 — Foundation & Working MVP
- [x] Basic project structure (TypeScript + Vite + Svelte 5)
- [x] Desktop shell with minimal UI (chat + input + status bar)
- [x] Agent Core with intent analysis
- [x] Provider Interface with OpenRouter connection
- [x] API key storage (encrypted local settings)
- [x] Streaming support
- [x] Basic conversation history
- [x] Workspace selection
- [x] Minimal filesystem tools (read, edit, create files)
- [x] API error handling
- [x] Stop generation capability

### Stage 2 — Context & Token Firewalls
- Context Firewall implementation
- Token Firewall with token counting/estimation
- Selective file reading
- History control and deduplication
- Token budget calculation before requests

### Stage 3 — Smart Context & Compaction
- Context limit detection
- Automatic context fullness detection
- Lightweight pruning (removing repeats, irrelevant messages)
- Structured compaction (Task State creation)
- Deep compaction with full Task State
- Loss verification after compaction

### Stage 4 — Tool Runtime & Workspace
- Tool Registry
- File system tools (read, edit, create, delete with permissions)
- Terminal tools with timeouts
- Git integration (status, diff, basic commands)
- Search tools (grep-like)
- Diff viewer
- Workspace boundaries and permissions

### Stage 5 — Skills Engine
- Skills Registry
- Discovery by keyword
- Lazy loading (instructions loaded only when needed)
- Trigger conditions
- Tool and MCP dependency checking

### Stage 6 — MCP Integration
- Local and remote MCP support
- Lazy connection and tool loading
- Schema management
- Permissions and error handling
- Integration with Skills

### Stage 7 — Provider Expansion & Model Router
- Additional provider adapters (Anthropic, Google Gemini, etc.)
- Model Router (auto selection: Main/Fast/Planning/Compaction/Vision)
- Fallback and custom endpoint support
- Local model (Ollama, LM Studio) support

### Stage 8 — Memory System
- Session Memory (current session info)
- Task Memory (current task details)
- Project Memory (important project info)
- User Preferences storage and retrieval

### Stage 9 — Theme Engine
- Theme Package Format (JSON + CSS variables)
- Theme Loader/Registry
- Theme Editor with Live Preview
- Import/Export functionality
- Pre-built themes: Ultra Minimal, Dark Terminal, Classic Winamp, Monochrome, Cyberpunk

### Stage 10 — UI/UX Polish
- Speed and convenience improvements
- Navigation and history enhancements
- Status indicators and token usage display
- Keyboard shortcuts management
- Advanced theme features

### Stage 11 — Optimization & Release
- Full performance audit (RAM, CPU, idle, startup)
- Build verification and smoke tests
- Regression and integration tests
- Production Windows build
- Installation and usage documentation

## 6. Testing Strategy

### 6.1 Unit Tests
- Individual module functionality (context firewall filtering, token counting, provider adapters)
- Type correctness across modules
- Tool runtime basic operations

### 6.2 Integration Tests
- End-to-end request flow: User request → Context selection → Provider → Response
- Compaction → restoration cycle (verify no critical info loss)
- Skill loading and execution flow
- MCP connection and tool discovery

### 6.3 Performance Tests
- Idle resource consumption measurement
- Startup time profiling
- Context compaction timing
- Token budget accuracy
- Memory usage under various loads (large history, many files)

### 6.4 Regression Tests
- After each stage: verify all previous functions still work
- Context preservation across compaction cycles
- Theme switching stability
- Provider failover scenarios

## 7. Performance Strategy

### 7.1 Target Metrics (idle/active)
- **Idle RAM:** < 50 MB (target; Node.js baseline ~30-40 MB + our modules)
- **Idle CPU:** < 1% (no polling, event-driven)
- **Startup time:** < 3 seconds (goal, measured from launch to first UI ready)
- **First response time:** < 5 seconds (depends on API, but local processing < 1s)
- **Context compaction:** < 1 second for typical session
- **Memory growth:** < 10 MB per hour of typical use (with proper cleanup)

### 7.2 Key Optimization Focus Areas
- **No polling:** All operations event-driven; timeouts only where absolutely necessary
- **Lazy initialization:** Components created only when needed
- **Selective loading:** Skills, MCP, tools loaded on demand
- **Disk-based history:** Old messages stored on disk, loaded on demand
- **Efficient compaction:** Only relevant info preserved; structured summaries
- **Token budget enforcement:** Hard limits before LLM requests
- **Resource cleanup:** Explicit disposal of unused streams, file handles, connections

### 7.3 Measurement methodology
- Use `process.memoryUsage()` at key points
- Performance entry timing for UI milestones
- Token counter via approximate encoding or model-specific tokenizer when available
- Real-world sessions: typical user tasks (file editing, questions, coding assistance)

## 8. Migration Path to Tauri/Rust

When Rust toolchain is available, migration plan:

1. Move Agent Core, Context Manager, Tool Runtime to Rust modules
2. Keep Provider adapters as FFI bindings to existing Node.js implementations or rewrite
3. Svelte frontend communicates with Tauri via existing WebView2/JavaScript bridge initially, then direct Rust calls
4. Migrate SQLite usage to Tauri's built-in storage or rusqlite
5. Update build configuration: replace Vite/Tauri config
6. Re-run all performance and integration tests

**Benefits post-migration:** Further reduced RAM/CPU, truly native startup (~200-500 ms), smaller distribution binary, system integration (tray, updater, etc.)

## 9. Key Design Principles (from spec)

1. **Lightweight by default.** Powerful when needed.
2. **Context-efficient by design.** Context Firewall, Token Firewall, Compaction Engine.
3. **Fully customizable.** Theme Engine, Provider System, Skills, MCP.
4. **Module independence.** UI doesn't depend on Core; Core doesn't depend on UI.
5. **Lazy everything.** Skills, MCP, tools, components — loaded only when needed.
6. **Economy of tokens.** Every LLM call counted; budget managed dynamically.
7. **Safety first.** Permissions, confirmations, boundaries.
8. **No monolith.** Modular architecture with clear interfaces.
9. **Context Firewall first.** Never send irrelevant info to LLM.
10. **User control.** Settings for all budgets, limits, modes.

---
*Document generated as part of Stage 0 — Analysis and Planning for Ultra-Lightweight AI Agent.*
*Target: Independent desktop application, Windows-first, multi-platform capable.*