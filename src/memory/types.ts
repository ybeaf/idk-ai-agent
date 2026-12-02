/** Memory categories */
export enum MemoryCategory {
  SESSION = 'session',
  TASK = 'task',
  PROJECT = 'project',
  USER_PREFERENCES = 'userPreferences',
}

/** A single memory entry */
export interface MemoryEntry {
  id: string;
  category: MemoryCategory;
  content: string;
  source?: string;
  timestamp: number;
  tags?: string[];
}

/** Query filter for retrieving memories */
export interface MemoryQuery {
  category?: MemoryCategory | MemoryCategory[];
  tags?: string[];
  source?: string;
  olderThan?: number; // milliseconds; keep entries newer than this
}

/** Storage result */
export interface MemoryStoreResult {
  entries: MemoryEntry[];
  total: number;
}