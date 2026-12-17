// The circular theme reveal (brief §7): the new theme grows out of the toggle
// as a circle, using the View Transitions API. Everything it touches (the
// document, matchMedia and the viewport size) is injected, so the unit tests
// can mock startViewTransition, matchMedia and animate.

/** Reveal duration in ms. */
export const REVEAL_DURATION = 845;
/** Reveal easing. */
export const REVEAL_EASING = "cubic-bezier(.4, 0, .2, 1)";
/** The pseudo-element the clip-path animates: the incoming page snapshot. */
export const REVEAL_PSEUDO = "::view-transition-new(root)";

/** The slice of a ViewTransition the reveal waits on. */
export interface RevealTransition {
  ready: Promise<unknown>;
}

/** The slice of `document` the reveal uses. */
export interface RevealDocument {
  documentElement: Pick<Element, "animate">;
  startViewTransition?: (update: () => void) => RevealTransition;
}

/** Everything {@link createThemeReveal} needs from the browser. */
export interface RevealEnv {
  document: RevealDocument;
  matchMedia: (query: string) => Pick<MediaQueryList, "matches">;
  innerWidth: number;
  innerHeight: number;
}

/** Applies a theme change, optionally animated from `origin`. */
export type ThemeReveal = (apply: () => void, origin: Element) => Promise<void>;

/** Radius that reaches the farthest viewport corner from (x, y). */
export function revealRadius(x: number, y: number, width: number, height: number): number {
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
}

/** The clip-path keyframes: a circle growing from 0 to `radius` at (x, y). */
export function revealKeyframes(x: number, y: number, radius: number): Keyframe[] {
  return [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${radius}px at ${x}px ${y}px)` }];
}

/** The instant fallback: apply the change with no animation. */
export const instantReveal: ThemeReveal = async (apply) => {
  apply();
};

/**
 * Build the reveal. It switches instantly when `startViewTransition` is
 * missing or the user prefers reduced motion; otherwise it snapshots the page,
 * applies the change and grows the new snapshot as a circle from the centre
 * of `origin`.
 */
export function createThemeReveal(env: RevealEnv): ThemeReveal {
  return async (apply, origin) => {
    const start = env.document.startViewTransition;
    if (typeof start !== "function" || env.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }

    const rect = origin.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = revealRadius(x, y, env.innerWidth, env.innerHeight);

    const transition = start.call(env.document, apply);
    try {
      await transition.ready;
    } catch {
      // The transition was skipped (e.g. the tab was hidden): the change has
      // still been applied, there's just nothing to animate.
      return;
    }
    env.document.documentElement.animate(revealKeyframes(x, y, radius), {
      duration: REVEAL_DURATION,
      easing: REVEAL_EASING,
      pseudoElement: REVEAL_PSEUDO,
    });
  };
}
