/** Theme metadata */
export interface ThemeMetadata {
  /** Unique theme identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Theme author */
  author: string;
  /** Version number */
  version: string;
  /** Compatible application versions */
  compatibility: string;
  /** Color palette: hex colors for key UI elements */
  colors: {
    /** Primary background */
    primaryBg: string;
    /** Secondary background */
    secondaryBg: string;
    /** Text color */
    text: string;
    /** Accent color */
    accent: string;
    /** Border color */
    border: string;
  };
  /** Typography */
  typography: {
    /** Font family */
    fontFamily: string;
    /** Base font size in rem */
    fontSize: string;
    /** Line height */
    lineHeight: string;
  };
  /** Component styles */
  components: {
    /** Chat message background */
    chatMessageBg: string;
    /** Input background */
    inputBg: string;
    /** Button background */
    buttonBg: string;
  };
  /** Effects */
  effects: {
    /** Transparency level (0-1) */
    transparency: number;
    /** Border radius (px) */
    borderRadius: string;
  };
  /** Asset references (images, icons, etc.) */
  assets: string[];
}
