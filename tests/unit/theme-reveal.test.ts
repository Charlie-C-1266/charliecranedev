import { describe, expect, it, vi } from "vitest";
import {
  createThemeReveal,
  instantReveal,
  REVEAL_DURATION,
  REVEAL_EASING,
  REVEAL_PSEUDO,
  type RevealEnv,
  revealKeyframes,
  revealRadius,
} from "../../src/theme-reveal.js";

/** A toggle whose centre is at (100, 20). */
function origin(): Element {
  const button = document.createElement("button");
  button.getBoundingClientRect = () => ({ left: 80, top: 0, width: 40, height: 40 }) as DOMRect;
  return button;
}

interface FakeEnvOptions {
  reducedMotion?: boolean;
  withTransitions?: boolean;
  ready?: Promise<unknown>;
}

function fakeEnv(options: FakeEnvOptions = {}) {
  const animate = vi.fn();
  const matchMedia = vi.fn((_query: string) => ({ matches: options.reducedMotion ?? false }));
  const startViewTransition = vi.fn((update: () => void) => {
    update();
    return { ready: options.ready ?? Promise.resolve() };
  });
  const env: RevealEnv = {
    document: {
      documentElement: { animate } as unknown as Pick<Element, "animate">,
      ...(options.withTransitions === false ? {} : { startViewTransition }),
    },
    matchMedia,
    innerWidth: 1000,
    innerHeight: 800,
  };
  return { env, animate, matchMedia, startViewTransition };
}

describe("revealRadius", () => {
  it("reaches the farthest corner of the viewport", () => {
    expect(revealRadius(100, 20, 1000, 800)).toBeCloseTo(Math.hypot(900, 780));
    expect(revealRadius(900, 700, 1000, 800)).toBeCloseTo(Math.hypot(900, 700));
  });
});

describe("revealKeyframes", () => {
  it("grows a circle from nothing at the given point", () => {
    expect(revealKeyframes(10, 20, 300)).toEqual([
      { clipPath: "circle(0px at 10px 20px)" },
      { clipPath: "circle(300px at 10px 20px)" },
    ]);
  });
});

describe("instantReveal", () => {
  it("applies the change straight away", async () => {
    const apply = vi.fn();
    await instantReveal(apply, origin());
    expect(apply).toHaveBeenCalledOnce();
  });
});

describe("createThemeReveal", () => {
  it("animates the new view as a circle from the toggle's centre", async () => {
    const { env, animate, startViewTransition, matchMedia } = fakeEnv();
    const apply = vi.fn();
    await createThemeReveal(env)(apply, origin());

    expect(matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();
    expect(animate).toHaveBeenCalledWith(revealKeyframes(100, 20, Math.hypot(900, 780)), {
      duration: REVEAL_DURATION,
      easing: REVEAL_EASING,
      pseudoElement: REVEAL_PSEUDO,
    });
  });

  it("uses exactly the brief's timing", () => {
    expect(REVEAL_DURATION).toBe(845);
    expect(REVEAL_EASING).toBe("cubic-bezier(.4, 0, .2, 1)");
    expect(REVEAL_PSEUDO).toBe("::view-transition-new(root)");
  });

  it("switches instantly when startViewTransition is missing", async () => {
    const { env, animate } = fakeEnv({ withTransitions: false });
    const apply = vi.fn();
    await createThemeReveal(env)(apply, origin());
    expect(apply).toHaveBeenCalledOnce();
    expect(animate).not.toHaveBeenCalled();
  });

  it("switches instantly when the user prefers reduced motion", async () => {
    const { env, animate, startViewTransition } = fakeEnv({ reducedMotion: true });
    const apply = vi.fn();
    await createThemeReveal(env)(apply, origin());
    expect(apply).toHaveBeenCalledOnce();
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(animate).not.toHaveBeenCalled();
  });

  it("skips the animation when the transition is aborted", async () => {
    const { env, animate } = fakeEnv({ ready: Promise.reject(new Error("skipped")) });
    const apply = vi.fn();
    await createThemeReveal(env)(apply, origin());
    expect(apply).toHaveBeenCalledOnce();
    expect(animate).not.toHaveBeenCalled();
  });
});
