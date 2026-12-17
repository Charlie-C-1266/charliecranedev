import { el } from "../dom.js";
import type { LanguageName, LanguageShare } from "../github/activity-types.js";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** The full month name of a `YYYY-MM-DD` date, e.g. "June" for 2026-06-17. Empty when unparseable. */
export function monthName(isoDate: string): string {
  const month = Number(isoDate.slice(5, 7));
  return MONTHS[month - 1] ?? "";
}

/** Fill the caption template's `{month}` from the bar's window start. */
export function languageCaption(template: string, since: string): string {
  return template.replace("{month}", monthName(since));
}

/** CSS modifier for a segment, e.g. "typescript"; the colour lives in tools.css. */
export function languageSlug(name: LanguageName): string {
  return name.toLowerCase();
}

/** Display form of a share, e.g. "46.5%". */
export function formatPercent(percent: number): string {
  return `${percent}%`;
}

/**
 * One bar segment. Its width comes from data, set through the CSSOM
 * (`style.flexGrow`), which the strict CSP allows; a `style="…"` attribute in
 * markup would be blocked.
 */
export function renderSegment(share: LanguageShare): HTMLElement {
  const segment = el("span", { class: `langbar__seg langbar__seg--${languageSlug(share.name)}` });
  segment.style.flexGrow = String(share.percent);
  return segment;
}

/** A legend entry: a coloured dot, the name and the percentage. */
export function renderLegendItem(share: LanguageShare): HTMLLIElement {
  return el("li", {
    class: "langbar__key",
    children: [
      el("span", {
        class: `langbar__dot langbar__seg--${languageSlug(share.name)}`,
        attrs: { "aria-hidden": "true" },
      }),
      share.name,
      " ",
      el("span", { class: "langbar__pct", text: formatPercent(share.percent) }),
    ],
  });
}

/**
 * The language bar (brief §4): the segmented bar, its legend and the caption.
 * The bar is decorative, since the legend carries the same figures as text.
 * Returns null when there are no shares, so the page never shows an empty bar.
 */
export function renderLanguageBar(shares: LanguageShare[], since: string, captionTemplate: string): HTMLElement | null {
  const visible = shares.filter((share) => share.percent > 0);
  if (visible.length === 0) {
    return null;
  }
  return el("div", {
    class: "langbar",
    attrs: { "data-testid": "language-bar" },
    children: [
      el("div", { class: "langbar__bar", attrs: { "aria-hidden": "true" }, children: visible.map(renderSegment) }),
      el("ul", { class: "langbar__legend", children: visible.map(renderLegendItem) }),
      el("p", { class: "langbar__caption", text: languageCaption(captionTemplate, since) }),
    ],
  });
}
