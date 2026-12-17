// Pure helpers for the contribution calendar (brief §4 Activity): laying the
// baked weeks out as a 7-row grid and wording the status line. No DOM here.

import type { ContributionDay, ContributionWeek } from "../github/activity-types.js";

/** Rows in a calendar column, Sunday first. */
export const DAYS_PER_WEEK = 7;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A calendar slot: a real day, or null for the padding in a partial first or last week. */
export type CalendarSlot = ContributionDay | null;

/** Parse a `YYYY-MM-DD` calendar date as UTC midnight, so the weekday never depends on the visitor's zone. */
function utcDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`);
}

/** Row of a date in a Sunday-first column: 0 (Sunday) … 6 (Saturday). */
export function weekdayIndex(isoDate: string): number {
  return utcDate(isoDate).getUTCDay();
}

/**
 * Lay each week out as exactly seven slots, Sunday at the top. A partial week
 * (the first and last usually are) is padded with nulls where its missing days
 * would sit, so every column lines up.
 */
export function calendarColumns(weeks: ContributionWeek[]): CalendarSlot[][] {
  return weeks.map((week) => {
    const column: CalendarSlot[] = Array.from({ length: DAYS_PER_WEEK }, () => null);
    for (const day of week) {
      column[weekdayIndex(day.date)] = day;
    }
    return column;
  });
}

/** en-GB number formatting, e.g. 1152 → "1,152". */
export function formatCount(count: number): string {
  return count.toLocaleString("en-GB");
}

/** A date as the status line shows it, e.g. "Sun 13 Dec 2026". */
export function formatDay(isoDate: string): string {
  const date = utcDate(isoDate);
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** "No contributions", "1 contribution" or "6 contributions". */
export function contributionPhrase(count: number): string {
  if (count === 0) {
    return "No contributions";
  }
  return `${formatCount(count)} ${count === 1 ? "contribution" : "contributions"}`;
}

/** The status line for a day, e.g. "6 contributions · Sun 13 Dec 2026". */
export function dayStatus(day: Pick<ContributionDay, "date" | "count">): string {
  return `${contributionPhrase(day.count)} · ${formatDay(day.date)}`;
}

/**
 * The grid's accessible name, summarising the year, e.g. "Contribution
 * calendar: 1,152 contributions from Sun 15 Dec 2025 to Thu 17 Dec 2026".
 */
export function calendarSummary(total: number, days: ContributionDay[]): string {
  const first = days[0];
  const last = days.at(-1);
  const span = first && last ? ` from ${formatDay(first.date)} to ${formatDay(last.date)}` : "";
  return `Contribution calendar: ${contributionPhrase(total).toLowerCase()}${span}`;
}

/** How far each navigation key moves through the chronological list of days. */
const KEY_STEPS: Record<string, number> = {
  ArrowUp: -1,
  ArrowDown: 1,
  ArrowLeft: -DAYS_PER_WEEK,
  ArrowRight: DAYS_PER_WEEK,
};

/**
 * Roving-tabindex navigation over the days, in date order: up/down move a day,
 * left/right a week (the same row, one column over), Home/End jump to the first
 * or last day. Returns the new index, the same index at an edge, or null for a
 * key the grid doesn't handle.
 */
export function nextDayIndex(index: number, key: string, length: number): number | null {
  if (key === "Home") {
    return 0;
  }
  if (key === "End") {
    return length - 1;
  }
  const step = KEY_STEPS[key];
  if (step === undefined) {
    return null;
  }
  const next = index + step;
  return next >= 0 && next < length ? next : index;
}
