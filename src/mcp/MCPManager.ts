import { MCPServerConfig, MCPConnection } from './mcpTypes.js';
import { EventEmitter } from 'events';

export class MCPManager extends EventEmitter {
  private clients: Map<string, { client: MCPClient; config: MCPServerConfig }> = new Map();
  private mcpServers: Map<string, MCPServerConfig> = new Map();

  constructor() {
    super();
  }

  registerServer(config: MCPServerConfig): void {
    this.mcpServers.set(config.id, config);
    
    const client = new MCPClient(config);
    client.connect().catch((err: unknown) => {
      console.error(`Failed to connect to MCP server ${config.id}:`, err instanceof Error ? err.message : String(err));
    });
    
    this.clients.set(config.id, { client, config });
  }

  getClient(id: string): MCPClient | undefined {
    return this.clients.get(id)?.client;
  }

  async start(): Promise<void> {
    for (const [id, config] of this.mcpServers.entries()) {
      try {
        await this.registerServer(config);
      } catch (err) {
        console.warn(`Could not register server ${id}:`, err instanceof Error ? err.message : String(err));
      }
    }
  }

  disconnectAll(): void {
    for (const { client } of this.clients.values()) {
      client.disconnect().catch(() => {});
    }
    this.clients.clear();
    this.mcpServers.clear();
  }

  async ensureConnected(id: string): Promise<MCPConnection> {
    const entry = this.clients.get(id);
    if (!entry) {
      throw new Error(`MCP server ${id} not registered`);
    }
    
    const { client } = entry;
    if (!client.isConnected()) {
      try {
        await client.connect();
      } catch (err) {
        throw new Error(`Failed to connect to MCP server ${id}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    return client.getConnection();
  }

  async discoverCapabilities(id: string): Promise<boolean> {
    const entry = this.clients.get(id);
    if (!entry) return false;
    
    const { client } = entry;
    if (!client.isConnected()) {
      try {
        await client.connect();
      } catch {
        return false;
      }
    }
    
    try {
      const toolsResult = await client.sendRequest('tools/list', {});
      const resourcesResult = await client.sendRequest('resources/list', {});
      const promptsResult = await client.sendRequest('prompts/list', {});
      
      return !!(
        (toolsResult && typeof toolsResult === 'object' && 'tools' in toolsResult && Array.isArray((toolsResult as Record<string, unknown>).tools)) &&
        (resourcesResult && typeof resourcesResult === 'object' && 'resources' in resourcesResult && Array.isArray((resourcesResult as Record<string, unknown>).resources)) &&
        (promptsResult && typeof promptsResult === 'object' && 'prompts' in promptsResult && Array.isArray((promptsResult as Record<string, unknown>).prompts))
      );
    } catch {
      return false;
    }
  }

  async executeTool(name: string, args: Record<string, unknown>, maxRetries = 3): Promise<unknown> {
    // Find which server has this tool
    for (const [, { client }] of this.clients.entries()) {
      const conn = client.getConnection();
      if (conn.tools?.some(t => t.name === name)) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          try {
            return await client.callTool(name, args);
          } catch (error) {
            if (attempt < maxRetries) {
              console.warn(`Tool call failed (attempt ${attempt}/${maxRetries}): ${name}`, error instanceof Error ? error.message : String(error));
              await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt)));
            } else {
              throw new Error(`Tool call failed after ${maxRetries} attempts: ${name}`);
            }
          }
        }
      }
    }
    throw new Error(`Tool not found: ${name}`);
  }

  async readResource(uri: string): Promise<unknown> {
    // Find which server has this resource
    for (const [, { client }] of this.clients.entries()) {
      const conn = client.getConnection();
      if (conn.resources?.some(r => r.uri === uri)) {
        return await client.readResource(uri);
      }
    }
    throw new Error(`Resource not found: ${uri}`);
  }

  async getPrompt(name: string, args?: Record<string, unknown>): Promise<unknown> {
    // Find which server has this prompt
    for (const [, { client }] of this.clients.entries()) {
      const conn = client.getConnection();
      if (conn.prompts?.some(p => p.name === name)) {
        return await client.getPrompt(name, args);
      }
    }
    throw new Error(`Prompt not found: ${name}`);
  }

  listAvailableTools(): string[] {
    const tools: string[] = [];
    for (const [, { client }] of this.clients.entries()) {
      const conn = client.getConnection();
      if (conn.tools) {
        tools.push(...conn.tools.map(t => t.name));
      }
    }
    return tools;
  }

  getAllServers(): MCPServerConfig[] {
    return Array.from(this.mcpServers.values());
  }

  getServerConfig(id: string): MCPServerConfig | undefined {
    return this.mcpServers.get(id);
  }

  removeServer(id: string): boolean {
    const entry = this.clients.get(id);
    if (entry) {
      entry.client.disconnect().catch(() => {});
      this.clients.delete(id);
    }
    return this.mcpServers.delete(id);
  }
}

// Import MCPClient from mcpClient
import { MCPClient } from './mcpClient.js';