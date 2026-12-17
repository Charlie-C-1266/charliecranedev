import { icon } from "./icons.js";
import { instantReveal, type ThemeReveal } from "./theme-reveal.js";
import type { Theme, ThemeToggleLabels } from "./types.js";

/** localStorage key holding the user's explicit theme choice. */
export const THEME_STORAGE_KEY = "theme";

/** The key earlier versions of the site used; read once and migrated. */
export const LEGACY_THEME_STORAGE_KEY = "tc-theme";

/** `<meta name="theme-color">` value per theme (the page background, --bg). */
export const THEME_COLORS: Readonly<Record<Theme, string>> = { light: "#F7F3E8", dark: "#111110" };

/** Dependencies for {@link ThemeController}, all injectable for testing. */
export interface ThemeControllerOptions {
  /** Toggle aria-labels for each theme state (authored in siteConfig.ui.themeToggle). */
  labels: ThemeToggleLabels;
  /** Element carrying the `data-theme` attribute (default: <html>). */
  root?: HTMLElement;
  /** Persistence for the chosen theme (default: window.localStorage). */
  storage?: Storage | undefined;
  /** `(prefers-color-scheme: dark)` query (default: from window.matchMedia). */
  media?: MediaQueryList | undefined;
  /** The `<meta name="theme-color">` to keep in step (default: the one in the document). */
  themeColor?: HTMLMetaElement | null;
  /** How a toggle click applies the change (default: instantly). */
  reveal?: ThemeReveal;
}

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

/** Resolve the default storage, tolerating environments where it throws. */
function defaultStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** Resolve the default colour-scheme media query, if the browser supports it. */
function defaultMedia(): MediaQueryList | undefined {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)");
  }
  return undefined;
}

/** The toggle's aria-label in a given theme: it names the action a click performs. */
export function toggleLabel(theme: Theme, labels: ThemeToggleLabels): string {
  return theme === "dark" ? labels.toLight : labels.toDark;
}

/**
 * Owns the single piece of UI state, the theme, and keeps the DOM, the
 * theme-color meta, any bound toggle buttons and persistence in sync. All
 * side-effect surfaces are injected so the controller is unit-testable.
 */
export class ThemeController {
  private readonly root: HTMLElement;
  private readonly storage: Storage | undefined;
  private readonly media: MediaQueryList | undefined;
  private readonly themeColor: HTMLMetaElement | null;
  private readonly labels: ThemeToggleLabels;
  private readonly reveal: ThemeReveal;
  private readonly toggles = new Set<HTMLButtonElement>();
  private current: Theme = "light";

  constructor(options: ThemeControllerOptions) {
    this.labels = options.labels;
    this.root = options.root ?? document.documentElement;
    this.storage = "storage" in options ? options.storage : defaultStorage();
    this.media = "media" in options ? options.media : defaultMedia();
    this.themeColor =
      options.themeColor !== undefined
        ? options.themeColor
        : document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    this.reveal = options.reveal ?? instantReveal;
  }

  /** The currently applied theme. */
  get theme(): Theme {
    return this.current;
  }

  /** Read the persisted choice (migrating the legacy key), or fall back to the OS preference. */
  resolveInitial(): Theme {
    const stored = this.readStored();
    if (stored) {
      return stored;
    }
    return this.media?.matches ? "dark" : "light";
  }

  /** Resolve and apply the initial theme. Call once on load. */
  init(): Theme {
    this.apply(this.resolveInitial(), false);
    return this.current;
  }

  /** Set the theme explicitly, persisting the choice. */
  set(theme: Theme): void {
    this.apply(theme, true);
  }

  /** Flip between light and dark, returning the new theme. */
  toggle(): Theme {
    this.set(this.next());
    return this.current;
  }

  /** Wire a toggle button: a click reveals the other theme from the button; its icon and label follow. */
  bindToggle(button: HTMLButtonElement): void {
    this.toggles.add(button);
    button.addEventListener("click", () => {
      const next = this.next();
      void this.reveal(() => this.set(next), button);
    });
    this.syncToggle(button);
  }

  private next(): Theme {
    return this.current === "dark" ? "light" : "dark";
  }

  private apply(theme: Theme, persist: boolean): void {
    this.current = theme;
    this.root.setAttribute("data-theme", theme);
    this.themeColor?.setAttribute("content", THEME_COLORS[theme]);
    if (persist) {
      this.writeStored(theme);
    }
    for (const button of this.toggles) {
      this.syncToggle(button);
    }
  }

  /** Moon in light mode, sun in dark mode; the label names the action. */
  private syncToggle(button: HTMLButtonElement): void {
    button.replaceChildren(icon(this.current === "dark" ? "sun" : "moon"));
    const label = toggleLabel(this.current, this.labels);
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
  }

  private readStored(): Theme | null {
    try {
      const value = this.storage?.getItem(THEME_STORAGE_KEY);
      if (isTheme(value)) {
        return value;
      }
      const legacy = this.storage?.getItem(LEGACY_THEME_STORAGE_KEY);
      if (isTheme(legacy)) {
        this.writeStored(legacy);
        return legacy;
      }
      return null;
    } catch {
      return null;
    }
  }

  private writeStored(theme: Theme): void {
    try {
      this.storage?.setItem(THEME_STORAGE_KEY, theme);
      this.storage?.removeItem(LEGACY_THEME_STORAGE_KEY);
    } catch {
      // Persistence is best-effort (e.g. Safari private mode throws).
    }
  }
}
