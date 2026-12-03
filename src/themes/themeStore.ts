export interface ThemeMetadata {
  id: string;
  name: string;
  author: string;
  version: string;
  compatibility: string;
  colors: {
    primaryBg: string;
    secondaryBg: string;
    text: string;
    accent: string;
    border: string;
  };
  typography: {
    fontFamily: string;
    fontSize: string;
    lineHeight: string;
  };
  components: {
    chatMessageBg: string;
    inputBg: string;
    buttonBg: string;
  };
  effects: {
    transparency: number;
    borderRadius: string;
  };
  assets: string[];
}

type ThemeListener = (themeId: string) => void;

export class ThemeStore {
  private currentThemeId: string = 'dark-terminal';
  private themes = new Map<string, ThemeMetadata>();
  private listeners = new Set<ThemeListener>();

  constructor() {
    this.loadFromLocalStorage();
    this.loadBuiltInThemes();
  }

  private loadFromLocalStorage(): void {
    try {
      const stored = localStorage.getItem('agent-themes');
      if (stored) {
        const themesData = JSON.parse(stored);
        if (themesData && themesData.themes) {
          for (const [id, theme] of Object.entries(themesData.themes)) {
            this.themes.set(id, theme);
          }
        }
      }
    } catch (e) {
      // ignore errors
    }
  }

  private persistCurrent(): void {
    const theme = this.themes.get(this.currentThemeId);
    if (theme) {
      try {
        localStorage.setItem('agent-themes', JSON.stringify({
          themes: Object.fromEntries(this.themes)
        }));
      } catch {}
    }
  }

  onChange(listener: ThemeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setTheme(themeId: string): void {
    if (!this.themes.has(themeId)) return;
    this.currentThemeId = themeId;
    this.persistCurrent();
    for (const listener of this.listeners) {
      listener(themeId);
    }
  }

  getCurrentTheme(): ThemeMetadata | undefined {
    return this.themes.get(this.currentThemeId);
  }

  listThemes(): ThemeMetadata[] {
    return Array.from(this.themes.values());
  }

  loadBuiltInThemes(): void {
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
  }
}

export const themeStore = new ThemeStore();