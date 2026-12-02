import { EventEmitter } from 'events';
import { spawn, ChildProcess } from 'child_process';
import { MCPServerConfig, MCPClientMessage, MCPServerMessage, MCPConnection, MCPTool, MCPResource, MCPPrompt, MCPServerCapabilities } from './mcpTypes.js';

export class MCPClient extends EventEmitter {
  private config: MCPServerConfig;
  private connection: MCPConnection;
  private process?: ChildProcess;
  private requestId = 0;
  private pendingRequests = new Map<number | string, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
  private messageBuffer = '';
  private connected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts: number;
  private reconnectTimeout?: NodeJS.Timeout;

  constructor(config: MCPServerConfig) {
    super();
    this.config = config;
    this.maxReconnectAttempts = config.reconnectAttempts ?? 3;
    this.connection = {
      serverId: config.id,
      status: 'disconnected',
    };
  }

  async connect(): Promise<void> {
    if (this.connected) return;
    
    this.connection.status = 'connecting';
    this.emit('statusChange', this.connection);

    try {
      if (this.config.type === 'local') {
        await this.connectLocal();
      } else {
        await this.connectRemote();
      }
      
      this.connected = true;
      this.reconnectAttempts = 0;
      await this.initialize();
      await this.discoverCapabilities();
      
      this.connection.status = 'connected';
      this.connection.connectedAt = Date.now();
      this.emit('statusChange', this.connection);
    } catch (error) {
      this.connection.status = 'error';
      this.connection.lastError = error instanceof Error ? error.message : String(error);
      this.emit('statusChange', this.connection);
      await this.handleReconnect();
      throw error;
    }
  }

  private async connectLocal(): Promise<void> {
    if (!this.config.command) {
      throw new Error('Local MCP server requires a command');
    }

    this.process = spawn(this.config.command, this.config.args ?? [], {
      env: { ...process.env, ...this.config.env },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    this.process.stdout?.on('data', (data) => this.handleData(data.toString()));
    this.process.stderr?.on('data', (data) => this.emit('stderr', data.toString()));
    this.process.on('error', (err) => this.emit('error', err));
    this.process.on('exit', (code) => this.handleExit(code));

    // Give the process time to start
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  private async connectRemote(): Promise<void> {
    if (!this.config.url) {
      throw new Error('Remote MCP server requires a URL');
    }
    // For remote connections, we'd use WebSocket or HTTP
    // This is a placeholder for future implementation
    throw new Error('Remote MCP connections not yet implemented');
  }

  private handleData(data: string): void {
    this.messageBuffer += data;
    const lines = this.messageBuffer.split('\n');
    this.messageBuffer = lines.pop() ?? '';

    for (const line of lines) {
      if (line.trim()) {
        try {
          const message = JSON.parse(line) as MCPServerMessage;
          this.handleMessage(message);
        } catch (err) {
          this.emit('parseError', err, line);
        }
      }
    }
  }

  private handleMessage(message: MCPServerMessage): void {
    const pending = this.pendingRequests.get(message.id);
    if (pending) {
      this.pendingRequests.delete(message.id);
      if (message.error) {
        pending.reject(new Error(`MCP Error ${message.error.code}: ${message.error.message}`));
      } else {
        pending.resolve(message.result);
      }
    } else {
      // Notification or response without matching request
      this.emit('notification', message);
    }
  }

  private handleExit(code: number | null): void {
    this.connected = false;
    this.connection.status = 'disconnected';
    this.emit('statusChange', this.connection);
    
    if (code !== 0 && this.config.autoConnect) {
      this.handleReconnect();
    }
  }

  private async handleReconnect(): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.emit('maxReconnectAttemptsReached');
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    
    this.reconnectTimeout = setTimeout(() => {
      this.connect().catch(() => {}); // Errors handled in connect()
    }, delay);
  }

  private async initialize(): Promise<void> {
    const result = await this.sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: {
        name: 'ultra-lightweight-ai-agent',
        version: '0.1.0',
      },
    });

    // Send initialized notification
    await this.sendNotification('notifications/initialized', {});
  }

  private async discoverCapabilities(): Promise<void> {
    try {
      // List tools
      const toolsResult = await this.sendRequest('tools/list', {});
      if (toolsResult && typeof toolsResult === 'object' && 'tools' in toolsResult) {
        this.connection.tools = toolsResult.tools as MCPTool[];
      }

      // List resources
      const resourcesResult = await this.sendRequest('resources/list', {});
      if (resourcesResult && typeof resourcesResult === 'object' && 'resources' in resourcesResult) {
        this.connection.resources = resourcesResult.resources as MCPResource[];
      }

      // List prompts
      const promptsResult = await this.sendRequest('prompts/list', {});
      if (promptsResult && typeof promptsResult === 'object' && 'prompts' in promptsResult) {
        this.connection.prompts = promptsResult.prompts as MCPPrompt[];
      }

      this.connection.capabilities = {
        tools: !!this.connection.tools?.length,
        resources: !!this.connection.resources?.length,
        prompts: !!this.connection.prompts?.length,
      };
    } catch (error) {
      // Capabilities discovery is optional
      this.emit('capabilitiesError', error);
    }
  }

  async sendRequest(method: string, params?: unknown): Promise<unknown> {
    if (!this.connected) {
      throw new Error('Not connected to MCP server');
    }

    const id = ++this.requestId;
    const message: MCPClientMessage = {
      jsonrpc: '2.0',
      id,
      method,
      params,
    };

    return new Promise((resolve, reject) => {
      this.pendingRequests.set(id, { resolve, reject });
      this.sendMessage(message);
      
      // Timeout after 30 seconds
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error(`Request timeout: ${method}`));
        }
      }, this.config.timeout ?? 30000);
    });
  }

  async sendNotification(method: string, params?: unknown): Promise<void> {
    if (!this.connected) return;
    
    const message: MCPClientMessage = {
      jsonrpc: '2.0',
      id: 0, // Notifications don't expect response
      method,
      params,
    };
    this.sendMessage(message);
  }

  private sendMessage(message: MCPClientMessage): void {
    const line = JSON.stringify(message) + '\n';
    if (this.process?.stdin?.writable) {
      this.process.stdin.write(line);
    }
  }

  async callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    return this.sendRequest('tools/call', { name, arguments: args });
  }

  async readResource(uri: string): Promise<unknown> {
    return this.sendRequest('resources/read', { uri });
  }

  async getPrompt(name: string, args?: Record<string, unknown>): Promise<unknown> {
    return this.sendRequest('prompts/get', { name, arguments: args });
  }

  getConnection(): MCPConnection {
    return { ...this.connection };
  }

  isConnected(): boolean {
    return this.connected;
  }

  async disconnect(): Promise<void> {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }
    
    if (this.process) {
      this.process.kill();
      this.process = undefined;
    }
    
    this.connected = false;
    this.connection.status = 'disconnected';
    this.emit('statusChange', this.connection);
  }
}