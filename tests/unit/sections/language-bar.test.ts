import { describe, expect, it } from "vitest";
import { siteConfig } from "../../../src/config.js";
import type { LanguageShare } from "../../../src/github/activity-types.js";
import {
  formatPercent,
  languageCaption,
  languageSlug,
  monthName,
  renderLanguageBar,
  renderLegendItem,
  renderSegment,
} from "../../../src/sections/language-bar.js";

const shares: LanguageShare[] = [
  { name: "TypeScript", percent: 46.5 },
  { name: "Python", percent: 42.9 },
  { name: "CSS", percent: 6.9 },
  { name: "Other", percent: 3.7 },
];
const template = siteConfig.tools.languageCaption;

describe("monthName", () => {
  it.each([
    ["2026-06-17", "June"],
    ["2026-01-01", "January"],
    ["2025-12-31", "December"],
  ])("%s → %s", (date, month) => {
    expect(monthName(date)).toBe(month);
  });

  it("is empty for an unparseable date", () => {
    expect(monthName("")).toBe("");
    expect(monthName("2026-13-01")).toBe("");
  });
});

describe("languageCaption", () => {
  it("derives the month from the baked window start", () => {
    expect(languageCaption(template, "2026-06-17")).toBe("Share of code across repos I've pushed to since June");
    expect(languageCaption(template, "2026-09-02")).toBe("Share of code across repos I've pushed to since September");
  });
});

describe("segments and legend", () => {
  it("slugs names and formats percentages", () => {
    expect(languageSlug("TypeScript")).toBe("typescript");
    expect(formatPercent(46.5)).toBe("46.5%");
  });

  it("sizes a segment from its share through the CSSOM", () => {
    const segment = renderSegment({ name: "Python", percent: 42.9 });
    expect(segment.className).toBe("langbar__seg langbar__seg--python");
    expect(segment.style.flexGrow).toBe("42.9");
  });

  it("renders a decorative dot, the name and the muted percentage", () => {
    const item = renderLegendItem({ name: "CSS", percent: 6.9 });
    expect(item.querySelector(".langbar__dot")?.getAttribute("aria-hidden")).toBe("true");
    expect(item.querySelector(".langbar__dot")?.classList.contains("langbar__seg--css")).toBe(true);
    expect(item.querySelector(".langbar__pct")?.textContent).toBe("6.9%");
    expect(item.textContent).toBe("CSS 6.9%");
  });
});

describe("renderLanguageBar", () => {
  it("renders the bar, the legend and the caption, in share order", () => {
    const bar = renderLanguageBar(shares, "2026-06-17", template);
    expect(bar?.getAttribute("data-testid")).toBe("language-bar");
    expect(bar?.querySelector(".langbar__bar")?.getAttribute("aria-hidden")).toBe("true");
    const segments = [...(bar?.querySelectorAll<HTMLElement>(".langbar__seg") ?? [])];
    expect(segments.map((s) => s.style.flexGrow)).toEqual(["46.5", "42.9", "6.9", "3.7"]);
    expect([...(bar?.querySelectorAll(".langbar__key") ?? [])].map((k) => k.textContent)).toEqual([
      "TypeScript 46.5%",
      "Python 42.9%",
      "CSS 6.9%",
      "Other 3.7%",
    ]);
    expect(bar?.querySelector(".langbar__caption")?.textContent).toBe(
      "Share of code across repos I've pushed to since June",
    );
  });

  it("skips zero shares", () => {
    const bar = renderLanguageBar(
      [
        { name: "TypeScript", percent: 100 },
        { name: "CSS", percent: 0 },
      ],
      "2026-06-17",
      template,
    );
    expect(bar?.querySelectorAll(".langbar__seg")).toHaveLength(1);
  });

  it("renders nothing without data", () => {
    expect(renderLanguageBar([], "2026-06-17", template)).toBeNull();
    expect(renderLanguageBar([{ name: "Other", percent: 0 }], "2026-06-17", template)).toBeNull();
  });
});
