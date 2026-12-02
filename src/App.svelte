<script setup lang="ts">
import { onMount } from 'svelte';
import type { Message } from './models/types.js';
import { themeStore } from './themes/themeStore.js';

let messages: Message[] = [];
let userInput = '';
let currentThemeId: string = 'dark-terminal';

const currentTheme = {
  colors: { primaryBg: '#0d0d0d', secondaryBg: '#1a1a1a', text: '#e0e0e0', accent: '#00d4aa', border: '#3a3a3a' },
  typography: { fontFamily: 'Courier New, monospace', fontSize: '1rem', lineHeight: '1.5' },
};

const themeName = (id: string) => {
  const t = themeStore.listThemes().find(t => t.id === id);
  return t ? t.name : id;
};

function handleThemeChange(e: Event) {
  const id = (e.target as HTMLSelectElement).value;
  themeStore.setTheme(id);
}
</script>

async function handleSubmit() {
  if (!userInput.trim()) return;
  
  addMessage('user', userInput);
  userInput = '';
  
  // Simulate thinking
  addMessage('assistant', 'Thinking...');
  
  // In real app, we'd call agent.executeTask()
  // For demo, we'll just echo back
  addMessage('assistant', `You said: ${userInput}`);
}
</script>

<div class="app" style="
  --bg-primary: {currentTheme.colors.primaryBg};
  --bg-secondary: {currentTheme.colors.secondaryBg};
  --text: {currentTheme.colors.text};
  --accent: {currentTheme.colors.accent};
  --border: {currentTheme.colors.border};
  --font-family: {currentTheme.typography.fontFamily};
  --font-size: {currentTheme.typography.fontSize};
  --line-height: {currentTheme.typography.lineHeight};
">
  <header class="app-header">
    <h1>Ultra-Lightweight AI Agent</h1>
    <select bind:value={currentThemeId} on:change={handleThemeChange} class="theme-selector">
      {#each themeStore.listThemes() as theme}
        <option value={theme.id}>{themeName(theme.id)}</option>
      {/each}
    </select>
  </header>

  <div class="chat-history">
    {#each messages as message}
      <div class="message {message.role}">
        <div class="message-header">
          <span class="role-{message.role}">{message.role}</span>
          <span class="timestamp">{new Date(message.timestamp).toLocaleTimeString()}</span>
        </div>
        <div class="message-content">{message.content}</div>
      </div>
    {/each}
  </div>
  
  <div class="input-area">
    <input 
      type="text" 
      bind:value={userInput}
      placeholder="Type your message..."
      on:keydown={(e) => e.key === 'Enter' && handleSubmit()}
      class="input-field"
    />
    <button on:click={handleSubmit} class="submit-btn">
      Send
    </button>
  </div>
</div>

<style>
.app {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  font-family: var(--font-family);
  font-size: var(--font-size);
  line-height: var(--line-height);
  background: var(--bg-primary);
  color: var(--text);
  min-height: 100vh;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border);
}

h1 {
  margin: 0;
  font-size: 1.5rem;
  color: var(--accent);
}

.theme-selector {
  padding: 8px 12px;
  background: var(--bg-secondary);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 4px;
  font-family: inherit;
  font-size: 0.9rem;
}

.chat-history {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 15px;
  max-height: 500px;
  overflow-y: auto;
  margin-bottom: 20px;
  background: var(--bg-secondary);
}

.message {
  margin: 10px 0;
  padding: 10px;
  border-radius: 4px;
  background: var(--bg-primary);
  border: 1px solid var(--border);
}

.message-header {
  display: flex;
  justify-content: space-between;
  font-size: 0.85em;
  opacity: 0.7;
  margin-bottom: 5px;
}

.role-user {
  color: var(--accent);
}

.role-assistant {
  color: #10b981;
}

.timestamp {
  font-size: 0.75em;
  opacity: 0.6;
}

.input-area {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}

.input-field {
  flex: 1;
  padding: 12px;
  background: var(--bg-secondary);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 4px;
  font-size: 1em;
  font-family: inherit;
}

.input-field:focus {
  outline: none;
  border-color: var(--accent);
}

.submit-btn {
  padding: 12px 20px;
  background-color: var(--accent);
  color: var(--bg-primary);
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  font-family: inherit;
  font-size: 1rem;
}

.submit-btn:hover {
  opacity: 0.9;
}

.status-panel {
  display: flex;
  gap: 20px;
  margin-top: 15px;
  padding: 10px;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 4px;
  font-size: 0.85rem;
  opacity: 0.8;
}
</style>