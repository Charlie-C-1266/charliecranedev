import { describe, expect, it } from "vitest";
import { siteConfig } from "../../../src/config.js";
import { renderActivity, renderHeadline, renderLive } from "../../../src/sections/activity.js";
import { seedActivity } from "../../../src/seed.js";
import { activityFixture } from "../helpers.js";

const content = siteConfig.activity;
const NOW = new Date("2026-12-17T12:00:00Z");

describe("renderLive", () => {
  it("is a decorative accent dot and Live from GitHub", () => {
    const live = renderLive(content);
    expect(live.textContent).toBe("Live from GitHub");
    expect(live.querySelector(".activity__dot")?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("renderHeadline", () => {
  it("bolds both figures, formatted en-GB", () => {
    const headline = renderHeadline(activityFixture(), content);
    expect(headline.textContent).toBe("1,152 contributions in the last year · 11 public repos");
    expect([...headline.querySelectorAll("strong")].map((s) => s.textContent)).toEqual(["1,152", "11"]);
  });

  it("shows only the repo count without a calendar", () => {
    const headline = renderHeadline(activityFixture({ weeks: [] }), content);
    expect(headline.textContent).toBe("11 public repos");
  });
});

describe("renderActivity", () => {
  const section = renderActivity(activityFixture(), content, "~/activity", NOW);

  it("is the #activity section shell with the live aside", () => {
    expect(section.getAttribute("id")).toBe("activity");
    expect(section.getAttribute("data-testid")).toBe("section-activity");
    expect(section.querySelector(".section__label")?.textContent).toBe("~/activity");
    expect(section.querySelector(".section__label-col .activity__live")?.textContent).toBe("Live from GitHub");
  });

  it("puts the polite status line beside the headline", () => {
    const status = section.querySelector('.activity__head [data-testid="contribution-status"]');
    expect(status?.getAttribute("aria-live")).toBe("polite");
    expect(status?.textContent).toBe("Hover a day for detail");
  });

  it("renders the calendar, the newest commits and the profile link", () => {
    expect(section.querySelector('[data-testid="contribution-grid"]')).not.toBeNull();
    const shas = [...section.querySelectorAll(".commit__sha")].map((s) => s.textContent);
    expect(shas).toEqual(["aaaaaa", "bbbbbb", "cccccc"]);
    const all = section.querySelector<HTMLAnchorElement>("a.activity__all");
    expect(all?.textContent).toBe("View all on GitHub ↗");
    expect(all?.getAttribute("href")).toBe("https://github.com/me");
  });

  it("filters the commit list by repo and back", () => {
    const fresh = renderActivity(activityFixture(), content, "~/activity", NOW);
    const shas = (): string[] => [...fresh.querySelectorAll(".commit__sha")].map((s) => String(s.textContent));
    const chip = (name: string) =>
      [...fresh.querySelectorAll<HTMLButtonElement>('[data-testid="repo-filter"] button')].find(
        (b) => b.textContent === name,
      );
    chip("PiLedger")?.click();
    expect(shas()).toEqual(["bbbbbb", "cccccc"]);
    chip("site")?.click();
    expect(shas()).toEqual(["aaaaaa"]);
    chip("All repos")?.click();
    expect(shas()).toEqual(["aaaaaa", "bbbbbb", "cccccc"]);
  });

  it("drops the calendar and status without baked weeks", () => {
    const bare = renderActivity(activityFixture({ weeks: [] }), content, "~/activity", NOW);
    expect(bare.querySelector('[data-testid="contribution-grid"]')).toBeNull();
    expect(bare.querySelector('[data-testid="contribution-status"]')).toBeNull();
  });

  it("renders the baked year as 53 × 7 squares, with the clock defaulting to now", () => {
    const real = renderActivity(seedActivity, content, "~/activity");
    expect(real.querySelectorAll('[data-testid="contribution-grid"] > .cal__day')).toHaveLength(53 * 7);
  });
});
