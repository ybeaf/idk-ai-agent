import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { ThemeMetadata } from './types.js';

const THEME_DIR = './.agent-themes';
const DEFAULT_THEME = 'dark-terminal';

export interface ThemeStoreEventMap {
  changed: [themeId: string];
  loaded: [theme: ThemeMetadata];
}

export type ThemeStoreEvent =
  | { type: 'changed'; themeId: string }
  | { type: 'loaded'; theme: ThemeMetadata };

export class ThemeStore extends EventEmitter<ThemeStoreEventMap> {
  private currentThemeId: string = DEFAULT_THEME;
  private themes = new Map<string, ThemeMetadata>();

  constructor() {
    super();
    this.loadFromDisk();
    this.loadBuiltInThemes();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(THEME_DIR)) return;
      const files = fs.readdirSync(THEME_DIR).filter(f => f.endsWith('.json'));
      for (const file of files) {
        try {
          const data = JSON.parse(
            fs.readFileSync(path.join(THEME_DIR, file), 'utf-8')
          );
          const theme: ThemeMetadata = data;
          this.themes.set(theme.id, theme);
          if (!this.currentThemeId) {
            this.currentThemeId = theme.id;
          }
        } catch {
          // skip corrupted theme files
        }
      }
    } catch {}
  }

  private persistCurrent(): void {
    const theme = this.themes.get(this.currentThemeId);
    if (theme) {
      try {
        if (!fs.existsSync(THEME_DIR)) {
          fs.mkdirSync(THEME_DIR, { recursive: true });
        }
        fs.writeFileSync(
          path.join(THEME_DIR, `${this.currentThemeId}.json`),
          JSON.stringify(theme, null, 2)
        );
        this.emit('changed', this.currentThemeId);
      } catch {}
    }
  }

  setTheme(themeId: string): void {
    if (!this.themes.has(themeId)) return;
    this.currentThemeId = themeId;
    this.persistCurrent();
    this.emit('changed', themeId);
  }

  getCurrentTheme(): ThemeMetadata | undefined {
    return this.themes.get(this.currentThemeId);
  }

  listThemes(): ThemeMetadata[] {
    return Array.from(this.themes.values());
  }

  private loadBuiltInThemes(): void {
    // Build-in themes are pre-registered; can also load from disk
    // For now, register the Winamp-inspired default
    const winampTheme: ThemeMetadata = {
      id: 'classic-winamp',
      name: 'Classic Winamp',
      author: 'Ultra-Lightweight AI Agent',
      version: '1.0.0',
      compatibility: '>=1.0.0',
      colors: {
        primaryBg: '#000000',
        secondaryBg: '#1a1a1a',
        text: '#ffffff',
        accent: '#ff5500',
        border: '#333333',
      },
      typography: {
        fontFamily: 'Verdana, Arial, sans-serif',
        fontSize: '1rem',
        lineHeight: '1.4',
      },
      components: {
        chatMessageBg: '#000000',
        inputBg: '#1a1a1a',
        buttonBg: '#333333',
      },
      effects: {
        transparency: 0.8,
        borderRadius: '0px',
      },
      assets: ['winamp-logo.png'],
    };
    this.themes.set(winampTheme.id, winampTheme);
    if (!this.currentThemeId) {
      this.currentThemeId = winampTheme.id;
    }

    // Dark terminal theme
    const darkTerminal: ThemeMetadata = {
      id: 'dark-terminal',
      name: 'Dark Terminal',
      author: 'Ultra-Lightweight AI Agent',
      version: '1.0.0',
      compatibility: '>=1.0.0',
      colors: {
        primaryBg: '#0d0d0d',
        secondaryBg: '#1a1a1a',
        text: '#e0e0e0',
        accent: '#00d4aa',
        border: '#3a3a3a',
      },
      typography: {
        fontFamily: "'Courier New', monospace",
        fontSize: '1rem',
        lineHeight: '1.5',
      },
      components: {
        chatMessageBg: '#0d0d0d',
        inputBg: '#1a1a1a',
        buttonBg: '#3a3a3a',
      },
      effects: {
        transparency: 0.95,
        borderRadius: '4px',
      },
      assets: [],
    };
    this.themes.set(darkTerminal.id, darkTerminal);
    if (!this.currentThemeId) {
      this.currentThemeId = darkTerminal.id;
    }

    // Cyberpunk theme
    const cyberpunk: ThemeMetadata = {
      id: 'cyberpunk',
      name: 'Cyberpunk',
      author: 'Ultra-Lightweight AI Agent',
      version: '1.0.0',
      compatibility: '>=1.0.0',
      colors: {
        primaryBg: '#0a0a1e',
        secondaryBg: '#1a0a2e',
        text: '#00ffef',
        accent: '#ff00a9',
        border: '#1a0a2e',
      },
      typography: {
        fontFamily: 'Orbitron, monospace',
        fontSize: '0.9rem',
        lineHeight: '1.4',
      },
      components: {
        chatMessageBg: '#0a0a1e',
        inputBg: '#1a0a2e',
        buttonBg: '#3a0a3d',
      },
      effects: {
        transparency: 0.7,
        borderRadius: '2px',
      },
      assets: [],
    };
    this.themes.set(cyberpunk.id, cyberpunk);
    if (!this.currentThemeId) {
      this.currentThemeId = cyberpunk.id;
    }

    // Monochrome theme
    const monochrome: ThemeMetadata = {
      id: 'monochrome',
      name: 'Monochrome',
      author: 'Ultra-Lightweight AI Agent',
      version: '1.0.0',
      compatibility: '>=1.0.0',
      colors: {
        primaryBg: '#f5f5f5',
        secondaryBg: '#e0e0e0',
        text: '#2d2d2d',
        accent: '#4a90e2',
        border: '#d0d0d0',
      },
      typography: {
        fontFamily: 'Georgia, serif',
        fontSize: '1rem',
        lineHeight: '1.5',
      },
      components: {
        chatMessageBg: '#f5f5f5',
        inputBg: '#e0e0e0',
        buttonBg: '#d0d0d0',
      },
      effects: {
        transparency: 1,
        borderRadius: '0px',
      },
      assets: [],
    };
    this.themes.set(monochrome.id, monochrome);
    if (!this.currentThemeId) {
      this.currentThemeId = monochrome.id;
    }

    // Ultra Minimal theme
    const ultraMinimal: ThemeMetadata = {
      id: 'ultra-minimal',
      name: 'Ultra Minimal',
      author: 'Ultra-Lightweight AI Agent',
      version: '1.0.0',
      compatibility: '>=1.0.0',
      colors: {
        primaryBg: '#ffffff',
        secondaryBg: '#f9f9f9',
        text: '#1a1a1a',
        accent: '#666666',
        border: '#dddddd',
      },
      typography: {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '1rem',
        lineHeight: '1.5',
      },
      components: {
        chatMessageBg: '#ffffff',
        inputBg: '#f9f9f9',
        buttonBg: '#dddddd',
      },
      effects: {
        transparency: 1,
        borderRadius: '0px',
      },
      assets: [],
    };
    this.themes.set(ultraMinimal.id, ultraMinimal);
    if (!this.currentThemeId) {
      this.currentThemeId = ultraMinimal.id;
    }

    this.persistCurrent();
    this.emit('loaded', this.getCurrentTheme()!);
  }
}

export const themeStore = new ThemeStore();