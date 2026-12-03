<script lang="ts">
import { onMount } from 'svelte';
import type { Message } from './models/types.js';

// theme data stored locally - no Node.js imports needed in browser
const storedThemes = JSON.parse(localStorage.getItem('agent-themes') || '{}');
const defaultThemes = {
  dark-terminal: { id: 'dark-terminal', name: 'Dark Terminal', colors: { primaryBg: '#0d0d0d', secondaryBg: '#1a1a1a', text: '#e0e0e0', accent: '#00d4aa', border: '#3a3a3a' }, typography: { fontFamily: 'Courier New, monospace', fontSize: '1rem', lineHeight: '1.5' } },
  cyberpunk: { id: 'cyberpunk', name: 'Cyberpunk', colors: { primaryBg: '#0a0a1e', secondaryBg: '#1a0a2e', text: '#00ffef', accent: '#ff00a9', border: '#1a0a2e' }, typography: { fontFamily: 'Orbitron, monospace', fontSize: '0.9rem', lineHeight: '1.4' } },
  classic_wina: { id: 'classic-winamp', name: 'Classic Winamp', colors: { primaryBg: '#000000', secondaryBg: '#1a1a1a', text: '#ffffff', accent: '#ff5500', border: '#333333' }, typography: { fontFamily: 'Verdana, Arial, sans-serif', fontSize: '1rem', lineHeight: '1.4' } },
  monochrome: { id: 'monochrome', name: 'Monochrome', colors: { primaryBg: '#f5f5f5', secondaryBg: '#e0e0e0', text: '#2d2d2d', accent: '#4a90e2', border: '#d0d0d0' }, typography: { fontFamily: 'Georgia, serif', fontSize: '1rem', lineHeight: '1.5' } },
  ultra_minimal: { id: 'ultra-minimal', name: 'Ultra Minimal', colors: { primaryBg: '#ffffff', secondaryBg: '#f9f9f9', text: '#1a1a1a', accent: '#666666', border: '#dddddd' }, typography: { fontFamily: 'system-ui, sans-serif', fontSize: '1rem', lineHeight: '1.5' } },
};

// Initialize themes from localStorage
let themes = new Map();
if (storedThemes && storedThemes.defaultThemes) {
  for (const [id, theme] of Object.entries(storedThemes.defaultThemes)) {
    themes.set(id, theme);
  }
}
if (themes.size === 0) {
  for (const [id, theme] of Object.entries(defaultThemes)) {
    themes.set(id, theme);
  }
}
localStorage.setItem('agent-themes', JSON.stringify({ defaultThemes: Object.fromEntries(themes) }));

let currentThemeId = localStorage.getItem('currentThemeId') || 'dark-terminal';
const themeName = (id) => themes.get(id) ? themes.get(id).name : id;

function setTheme(id) {
  currentThemeId = id;
  localStorage.setItem('currentThemeId', id);
}

// Store reference for binding
const themeStore = { listThemes: () => Array.from(themes.values()), setTheme, getCurrentTheme: () => themes.get(currentThemeId) };
</script>

<div class="app" style="
  --bg-primary: {themeStore.getCurrentTheme().colors.primaryBg};
  --bg-secondary: {themeStore.getCurrentTheme().colors.secondaryBg};
  --text: {themeStore.getCurrentTheme().colors.text};
  --accent: {themeStore.getCurrentTheme().colors.accent};
  --border: {themeStore.getCurrentTheme().colors.border};
  --font-family: {themeStore.getCurrentTheme().typography.fontFamily};
  --font-size: {themeStore.getCurrentTheme().typography.fontSize};
  --line-height: {themeStore.getCurrentTheme().typography.lineHeight};
">
  <header class="app-header">
    <h1>Ultra-Lightweight AI Agent</h1>
    <select bind:value={currentThemeId} on:change={() => setTheme(currentThemeId)} class="theme-selector">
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
</style>

<script>
let messages: Message[] = [];
let userInput = '';

async function handleSubmit() {
  if (!userInput.trim()) return;
  
  addMessage('user', userInput);
  userInput = '';
  
  // Simulate thinking
  addMessage('assistant', 'Thinking...');
  
  // In real app, we'd call agent.executeTask()
  // For demo, we'll just echo back after a delay
  setTimeout(() => {
    // Remove "Thinking..." and replace with echo
    const thinkingIdx = messages.findIndex(m => m.role === 'assistant' && m.content === 'Thinking...');
    if (thinkingIdx >= 0) {
      messages[thinkingIdx] = { role: 'assistant', content: `You said: ${userInput || '<empty>'}`, timestamp: Date.now() };
    } else {
      messages.push({ role: 'assistant', content: `You said: ${userInput || '<empty>'}`, timestamp: Date.now() });
    }
    // Re-render by updating messages
    // Svelte will handle reactivity
  }, 500);
}

function addMessage(role: string, content: string) {
  messages.push({ role, content, timestamp: Date.now() });
}

// Demo: after submit, echo the input back
// In real usage, this would be replaced with agent.executeTask()
</script>