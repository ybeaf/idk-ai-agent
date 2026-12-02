import type { Message } from '../models/types.ts';
import { tokenFirewall } from '../firewalls/tokenFirewall.ts';
import { CompactionLevel } from '../models/enums.ts';
import { taskStateStore, type TaskStateStore } from './taskStateStore.ts';

export interface TaskState {
  currentGoal: string | null;
  userRequirements: string[];
  constraints: string[];
  importantDecisions: string[];
  completedTasks: string[];
  pendingTasks: string[];
  projectContext: string | null;
  relevantFiles: string[];
  toolResults: string[];
  errors: string[];
  knownIssues: string[];
  nextSteps: string[];
  criticalInformation: string[];
}

export interface CompactionResult {
  compactedContext: Message[];
  taskState: TaskState;
  level: CompactionLevel;
  lostImportant: boolean;
  summary: string;
}

export interface CompactionEngineOptions {
  maxTokens?: number;
  preserveGoals?: boolean;
  preserveConstraints?: boolean;
  preserveToolResults?: boolean;
  preserveErrors?: boolean;
}

export interface LossReport {
  lost: boolean;
  lostItems: string[];
  details: string[];
}

export class CompactionEngine {
  private options: Required<CompactionEngineOptions>;
  private taskStateStore: TaskStateStore;

  constructor(options: CompactionEngineOptions = {}, taskStateStoreInstance?: TaskStateStore) {
    this.options = {
      maxTokens: 50000,
      preserveGoals: true,
      preserveConstraints: true,
      preserveToolResults: true,
      preserveErrors: true,
      ...options,
    } as Required<CompactionEngineOptions>;
    this.taskStateStore = taskStateStoreInstance ?? taskStateStore;
  }

  /** Main entry point: compacts `context` according to `level` and stores the TaskState. */
  compact(
    context: Message[],
    level: CompactionLevel,
    maxTokens: number,
    taskGoal?: string,
    sessionId?: string
  ): CompactionResult {
    if (level === CompactionLevel.NONE) {
      const kept = this.truncateMessages(context, maxTokens);
      const taskState = this.extractTaskState(context);
      if (sessionId) this.taskStateStore.upsert(sessionId, taskState);
      return {
        compactedContext: kept,
        taskState,
        level: CompactionLevel.NONE,
        lostImportant: kept.length !== context.length,
        summary: 'No compaction applied',
      };
    }

    if (level === CompactionLevel.STRUCTURED) {
      const result = this.compactStructured(context, maxTokens, taskGoal);
      if (sessionId) this.taskStateStore.upsert(sessionId, result.taskState);
      return result;
    }

    if (level === CompactionLevel.DEEP) {
      const result = this.compactDeep(context, maxTokens, taskGoal);
      if (sessionId) this.taskStateStore.upsert(sessionId, result.taskState);
      return result;
    }

    const result = this.compactLight(context, maxTokens);
    if (sessionId) this.taskStateStore.upsert(sessionId, result.taskState);
    return result;
  }

  /** Lightweight: drop duplicates, prioritize recent, truncate. */
  private compactLight(context: Message[], maxTokens: number): CompactionResult {
    const deduped = tokenFirewall.removeDuplicates(context);
    const prioritized = tokenFirewall.prioritizeRecents(deduped, 20);
    const kept = this.truncateMessages(prioritized, maxTokens);
    return {
      compactedContext: kept,
      taskState: this.extractTaskState(context),
      level: CompactionLevel.LIGHT,
      lostImportant: kept.length !== context.length,
      summary: 'Removed duplicates, prioritized recent messages, truncated',
    };
  }

  /** Structured: light pruning + full TaskState extraction. */
  private compactStructured(context: Message[], maxTokens: number, taskGoal?: string): CompactionResult {
    const pruned = this.compactLight(context, Math.max(2000, maxTokens / 2));
    const taskState = this.extractFullTaskState(context, taskGoal);
    return {
      compactedContext: pruned.compactedContext,
      taskState,
      level: CompactionLevel.STRUCTURED,
      lostImportant: pruned.lostImportant,
      summary: 'Structured compaction with Task State extraction',
    };
  }

  /** Deep: keep only TaskState + key messages that reference TaskState items. */
  private compactDeep(context: Message[], maxTokens: number, taskGoal?: string): CompactionResult {
    const taskState = this.extractFullTaskState(context, taskGoal);
    const kept = this.reconstructKeyMessages(context, taskState, maxTokens);
    return {
      compactedContext: kept,
      taskState,
      level: CompactionLevel.DEEP,
      lostImportant: kept.length === 0,
      summary: 'Deep compaction with full Task State preservation',
    };
  }

  /** Reconstruct a working context from stored TaskState + recent messages. */
  restoreContext(
    sessionId: string,
    recentMessages: Message[],
    maxTokens: number
  ): Message[] | null {
    const stored = this.taskStateStore.get(sessionId);
    if (!stored) return null;

    const parts: Message[] = [];

    // 1. System prompt with TaskState summary
    const summary = this.buildTaskStateSummary(stored);
    if (summary) {
      parts.push({
        id: `taskstate-${sessionId}`,
        role: 'system',
        content: `Task State (restored after compaction):\n${summary}`,
        timestamp: Date.now(),
      });
    }

    // 2. Re-include key files / errors / next steps as concise user messages
    if (stored.relevantFiles.length) {
      parts.push({
        id: `files-${sessionId}`,
        role: 'user',
        content: `Relevant files: ${stored.relevantFiles.join(', ')}`,
        timestamp: Date.now(),
      });
    }
    if (stored.errors.length) {
      parts.push({
        id: `errors-${sessionId}`,
        role: 'user',
        content: `Known errors: ${stored.errors.join('; ')}`,
        timestamp: Date.now(),
      });
    }
    if (stored.nextSteps.length) {
      parts.push({
        id: `nextsteps-${sessionId}`,
        role: 'user',
        content: `Next steps: ${stored.nextSteps.join('; ')}`,
        timestamp: Date.now(),
      });
    }

    // 3. Append recent actual messages (they are already in the conversation)
    parts.push(...recentMessages);

    // 4. Truncate to maxTokens
    return this.truncateMessages(parts, maxTokens);
  }

  /** Verify no critical information was lost between two TaskStates. */
  verifyLoss(original: TaskState, current: TaskState): LossReport {
    const lostItems: string[] = [];
    const details: string[] = [];

    const checkArray = (label: string, orig: string[], curr: string[]) => {
      const origSet = new Set(orig);
      for (const item of orig) {
        if (!curr.some((c) => c === item)) {
          lostItems.push(`${label}: ${item}`);
          details.push(`Lost ${label} "${item}" during compaction`);
        }
      }
    };

    if (this.options.preserveGoals && original.currentGoal && original.currentGoal !== current.currentGoal) {
      lostItems.push(`goal: ${original.currentGoal}`);
      details.push(`Goal changed/lost: "${original.currentGoal}"`);
    }
    if (this.options.preserveConstraints) {
      checkArray('constraint', original.constraints, current.constraints);
    }
    if (this.options.preserveToolResults) {
      checkArray('tool_result', original.toolResults, current.toolResults);
    }
    if (this.options.preserveErrors) {
      checkArray('error', original.errors, current.errors);
    }
    checkArray('decision', original.importantDecisions, current.importantDecisions);
    checkArray('completed', original.completedTasks, current.completedTasks);
    checkArray('pending', original.pendingTasks, current.pendingTasks);
    checkArray('file', original.relevantFiles, current.relevantFiles);
    checkArray('issue', original.knownIssues, current.knownIssues);
    checkArray('next_step', original.nextSteps, current.nextSteps);
    checkArray('critical', original.criticalInformation, current.criticalInformation);

    return { lost: lostItems.length > 0, lostItems, details };
  }

  private truncateMessages(messages: Message[], maxTokens: number): Message[] {
    if (tokenFirewall.countContextTokens(messages) <= maxTokens) return messages;
    const result: Message[] = [];
    let current = 0;
    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i];
      const tokens = msg.tokens ?? 0;
      if (current + tokens > maxTokens) break;
      result.unshift(msg);
      current += tokens;
    }
    return result;
  }

  private extractTaskState(context: Message[]): TaskState {
    const text = context.map((m) => `${m.role}: ${m.content}`).join('\n');
    return {
      currentGoal: this.extractGoal(text),
      userRequirements: this.extractConstraints(text).slice(0, 5),
      constraints: this.extractConstraints(text).slice(0, 5),
      importantDecisions: this.extractDecisions(text).slice(0, 3),
      completedTasks: this.extractCompleted(text),
      pendingTasks: this.extractPending(text),
      projectContext: this.extractProjectContext(text),
      relevantFiles: this.extractFiles(text),
      toolResults: this.extractToolResults(text),
      errors: this.extractErrors(text),
      knownIssues: this.extractIssues(text),
      nextSteps: this.extractNextSteps(text),
      criticalInformation: this.extractCriticalInfo(text),
    };
  }

  private extractFullTaskState(context: Message[], taskGoal?: string): TaskState {
    const state = this.extractTaskState(context);
    if (taskGoal && !state.currentGoal) state.currentGoal = taskGoal;
    return state;
  }

  private buildTaskStateSummary(state: TaskState): string {
    const lines: string[] = [];
    if (state.currentGoal) lines.push(`Goal: ${state.currentGoal}`);
    if (state.constraints.length) lines.push(`Constraints: ${state.constraints.join('; ')}`);
    if (state.importantDecisions.length) lines.push(`Decisions: ${state.importantDecisions.join('; ')}`);
    if (state.completedTasks.length) lines.push(`Completed: ${state.completedTasks.join('; ')}`);
    if (state.pendingTasks.length) lines.push(`Pending: ${state.pendingTasks.join('; ')}`);
    if (state.projectContext) lines.push(`Project: ${state.projectContext}`);
    if (state.relevantFiles.length) lines.push(`Files: ${state.relevantFiles.join(', ')}`);
    if (state.toolResults.length) lines.push(`Tool results: ${state.toolResults.join('; ')}`);
    if (state.errors.length) lines.push(`Errors: ${state.errors.join('; ')}`);
    if (state.knownIssues.length) lines.push(`Issues: ${state.knownIssues.join('; ')}`);
    if (state.nextSteps.length) lines.push(`Next: ${state.nextSteps.join('; ')}`);
    if (state.criticalInformation.length) lines.push(`Critical: ${state.criticalInformation.join('; ')}`);
    return lines.join('\n');
  }

  private reconstructKeyMessages(context: Message[], taskState: TaskState, maxTokens: number): Message[] {
    const triggers = [
      ...taskState.completedTasks,
      ...taskState.nextSteps,
      ...taskState.errors,
      ...taskState.importantDecisions,
      ...taskState.criticalInformation,
    ];
    const kept: Message[] = [];
    for (const msg of context) {
      const contentLower = msg.content.toLowerCase();
      if (triggers.some((t) => contentLower.includes(t.toLowerCase()))) {
        kept.push(msg);
      }
    }
    if (kept.length === 0) {
      return this.truncateMessages(context, Math.min(1000, maxTokens));
    }
    return this.truncateMessages(kept, maxTokens);
  }

  // ---- regex extractors ----
  private extractGoal(text: string): string | null {
    const m = text.match(/goal[:\s]+(.+)/i);
    return m ? m[1].trim().slice(0, 200) : null;
  }
  private extractConstraints(text: string): string[] {
    return (text.match(/constraint[:\s]+(.+)/gi) || [])
      .map((m) => m.replace(/constraint[:\s]+/i, '').trim())
      .filter(Boolean)
      .slice(0, 5);
  }
  private extractDecisions(text: string): string[] {
    return (text.match(/decision[:\s]+(.+)/gi) || [])
      .map((m) => m.replace(/decision[:\s]+/i, '').trim())
      .filter(Boolean)
      .slice(0, 3);
  }
  private extractCompleted(text: string): string[] {
    return (text.match(/completed[:\s]+(.+)/gi) || [])
      .map((m) => m.replace(/completed[:\s]+/i, '').trim())
      .filter(Boolean)
      .slice(0, 3);
  }
  private extractPending(text: string): string[] {
    return (text.match(/next[:\s]+(.+)|pending[:\s]+(.+)|todo[:\s]+(.+)/gi) || [])
      .map((m) => m.replace(/next[:\s]+/i, '').replace(/pending[:\s]+/i, '').replace(/todo[:\s]+/i, '').trim())
      .filter(Boolean)
      .slice(0, 3);
  }
  private extractProjectContext(text: string): string | null {
    const m = text.match(/project[:\s]+context[:\s]+(.+)/i);
    return m ? m[1].trim().slice(0, 300) : null;
  }
  private extractFiles(text: string): string[] {
    return (text.match(/\b\w+[\/\\]\w+\.\w+\b/g) || []).slice(0, 5);
  }
  private extractToolResults(text: string): string[] {
    return (text.match(/tool result[:\s]+(.+)/gi) || [])
      .map((m) => m.replace(/tool result[:\s]+/i, '').trim())
      .filter(Boolean)
      .slice(0, 3);
  }
  private extractErrors(text: string): string[] {
    return (text.match(/error[:\s]+(.+)/gi) || [])
      .map((m) => m.replace(/error[:\s]+/i, '').trim())
      .filter(Boolean)
      .slice(0, 3);
  }
  private extractIssues(text: string): string[] {
    return (text.match(/issue[:\s]+(.+)/gi) || [])
      .map((m) => m.replace(/issue[:\s]+/i, '').trim())
      .filter(Boolean)
      .slice(0, 3);
  }
  private extractNextSteps(text: string): string[] {
    return (text.match(/next step[:\s]+(.+)/gi) || [])
      .map((m) => m.replace(/next step[:\s]+/i, '').trim())
      .filter(Boolean)
      .slice(0, 3);
  }
  private extractCriticalInfo(text: string): string[] {
    return (text.match(/critical[:\s]+(.+)|important[:\s]+(.+)/gi) || [])
      .map((m) => m.replace(/critical[:\s]+/i, '').replace(/important[:\s]+/i, '').trim())
      .filter(Boolean)
      .slice(0, 5);
  }
}

export const compactionEngine = new CompactionEngine();
export default CompactionEngine;