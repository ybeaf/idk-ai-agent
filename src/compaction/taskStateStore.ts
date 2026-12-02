import type { TaskState } from './compactionEngine.ts';

/**
 * Persistent, structured Task State store.
 * Important facts survive compaction and long sessions by living outside the
 * transient conversation context (as required by spec: Task State must be
 * available in an external structured store, not only in summaries).
 */
export class TaskStateStore {
  private states = new Map<string, TaskState>();

  upsert(sessionId: string, state: TaskState): TaskState {
    this.states.set(sessionId, state);
    return state;
  }

  get(sessionId: string): TaskState | undefined {
    return this.states.get(sessionId);
  }

  remove(sessionId: string): void {
    this.states.delete(sessionId);
  }

  clear(): void {
    this.states.clear();
  }

  getAll(): TaskState[] {
    return Array.from(this.states.values());
  }

  size(): number {
    return this.states.size;
  }
}

export const taskStateStore = new TaskStateStore();
export default TaskStateStore;
