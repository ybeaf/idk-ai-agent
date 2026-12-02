import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import {
  MemoryCategory,
  MemoryEntry,
  MemoryQuery,
  MemoryStoreResult,
} from './types.js';

const STORAGE_DIR = './.agent-memory';

export class MemoryStore extends EventEmitter {
  private store = new Map<MemoryCategory, MemoryEntry[]>();

  constructor() {
    super();
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!fs.existsSync(STORAGE_DIR)) return;
    for (const cat of Object.values(MemoryCategory)) {
      try {
        const data = fs.readFileSync(`${STORAGE_DIR}/${cat}.json`, 'utf-8');
        this.store.set(cat, JSON.parse(data));
      } catch {
        this.store.set(cat, []);
      }
    }
  }

  private persist(category: MemoryCategory): void {
    try {
      fs.writeFileSync(`${STORAGE_DIR}/${category}.json`, JSON.stringify(this.store.get(category) || [], null, 2));
    } catch {}
  }

  add(entry: Omit<MemoryEntry, 'id' | 'timestamp'>): MemoryEntry {
    const newEntry: MemoryEntry = {
      ...entry,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    };
    const arr = this.store.get(entry.category) || [];
    arr.push(newEntry);
    this.store.set(entry.category, arr);
    this.persist(entry.category);
    this.emit('added', newEntry);
    return newEntry;
  }

  get(id: string): MemoryEntry | undefined {
    for (const arr of this.store.values()) {
      const found = arr.find(e => e.id === id);
      if (found) return found;
    }
    return undefined;
  }

  query(q: MemoryQuery): MemoryStoreResult {
    let entries: MemoryEntry[] = [];
    const categories = q.category
      ? (Array.isArray(q.category) ? q.category : [q.category])
      : Object.values(MemoryCategory);
    for (const cat of categories) {
      const arr = this.store.get(cat) || [];
      entries = entries.concat(arr);
    }
    if (q.tags?.length) {
      entries = entries.filter(e => e.tags?.some(t => q.tags!.includes(t)));
    }
    if (q.source) {
      entries = entries.filter(e => e.source === q.source);
    }
    const olderThan = q.olderThan;
    if (olderThan) {
      entries = entries.filter(e => e.timestamp > olderThan);
    }
    return { entries, total: entries.length };
  }

  remove(id: string): boolean {
    for (const [cat, arr] of this.store.entries()) {
      const idx = arr.findIndex(e => e.id === id);
      if (idx >= 0) {
        arr.splice(idx, 1);
        this.persist(cat);
        this.emit('removed', { id, category: cat });
        return true;
      }
    }
    return false;
  }

  clear(category?: MemoryCategory): void {
    if (category) {
      this.store.set(category, []);
      this.persist(category);
    } else {
      for (const cat of Object.values(MemoryCategory)) {
        this.store.set(cat, []);
        this.persist(cat);
      }
    }
    this.emit('cleared', category);
  }

  getAll(category: MemoryCategory): MemoryEntry[] {
    return this.store.get(category) || [];
  }

  size(): number {
    let total = 0;
    for (const arr of this.store.values()) total += arr.length;
    return total;
  }
}

export const memoryStore = new MemoryStore();