import type { Message } from '../models/types.ts';

export interface Tool {
  name: string;
  description: string;
  execute: (args: Record<string, unknown>) => Promise<string | null>;
  timeoutMs?: number;
  permission: 'always_allow' | 'ask_every_time' | 'deny';
}

export class ToolRegistry {
  private tools = new Map<string, Tool>();

  register(tool: Tool): void {
    this.tools.set(tool.name, tool);
  }

  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  list(): Tool[] {
    return Array.from(this.tools.values());
  }

  listByPermission(permission: 'always_allow' | 'ask_every_time' | 'deny'): Tool[] {
    return Array.from(this.tools.values()).filter(t => t.permission === permission);
  }
}

export const toolRegistry = new ToolRegistry();

