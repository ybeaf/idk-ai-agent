// Shared enums

export enum AgentStatus {
  IDLE = 'idle',
  THINKING = 'thinking',
  PLANNING = 'planning',
  EXECUTING = 'executing',
  WAITING_APPROVAL = 'waiting_approval',
  COMPLETED = 'completed',
  FAILED = 'failed',
  STOPPED = 'stopped',
}

export enum ToolPermission {
  ALWAYS_ALLOW = 'always_allow',
  ASK_EVERY_TIME = 'ask_every_time',
  DENY = 'deny',
}

export enum CompactionLevel {
  NONE = 'none',
  LIGHT = 'light',
  STRUCTURED = 'structured',
  DEEP = 'deep',
}

export enum SkillStatus {
  AVAILABLE = 'available',
  LOADING = 'loading',
  LOADED = 'loaded',
  ERROR = 'error',
  NOT_FOUND = 'not_found',
}

export enum ConnectionStatus {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  ERROR = 'error',
}

