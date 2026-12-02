# Stage 8 — Theme Engine — IN PROGRESS

## Planned deliverables (per Architecture.md specification)

### Theme Package Format
- **JSON + CSS variables + assets**
- **Metadata**: Theme ID, Name, Author, Version, Compatibility
- **Colors**, **Typography**, **Layout**, **Component styles**, **Effects**, **Assets**

### Built-in Themes (from spec)
- **Ultra Minimal**
- **Dark Terminal**
- **Classic Winamp** (the reference Winamp skin concept)
- **Monochrome**
- **Cyberpunk**

### Theme Editor
- Live Preview
- Save
- Copy theme
- Import/Export (JSON)
- Create from scratch
- Reset individual settings

## Start: Implement Theme Loading/Storage

1. `src/themes/types.ts` — Theme metadata interface
2. `src/themes/themeStore.ts` — Local storage of theme (JSON file)
3. `src/themes/defaultTheme.ts` — Default theme (dark terminal)
4. Wire into `src/App.svelte` — theme switcher

## Next after theme basic: Stage 9 — UI/UX Polish
