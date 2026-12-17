import { type CalendarSlot, calendarColumns, calendarSummary, dayStatus, nextDayIndex } from "../activity/calendar.js";
import { el } from "../dom.js";
import type { ContributionLevel, ContributionWeek } from "../github/activity-types.js";
import type { ActivityContent } from "../types.js";

/** Class of a square at a heat level; the colours live in activity.css. */
export function levelClass(level: ContributionLevel): string {
  return `cal__day cal__day--l${level}`;
}

/**
 * One calendar square. A real day carries its date and count for the status
 * line and is focusable from script (tabindex -1; the roving stop gets 0). A
 * padding slot in a partial week is an empty, non-focusable placeholder.
 */
export function renderSlot(slot: CalendarSlot): HTMLElement {
  if (slot === null) {
    return el("span", { class: "cal__day cal__day--pad" });
  }
  return el("span", {
    class: levelClass(slot.level),
    attrs: { tabindex: "-1" },
    dataset: { date: slot.date, count: String(slot.count) },
  });
}

/** The "less ▢▢▢▢▢ more" key under the calendar. */
export function renderCalendarLegend(content: ActivityContent): HTMLElement {
  const levels: ContributionLevel[] = [0, 1, 2, 3, 4];
  return el("div", {
    class: "cal-legend",
    children: [
      content.legendLess,
      el("span", {
        class: "cal-legend__swatches",
        attrs: { "aria-hidden": "true" },
        children: levels.map((level) => el("span", { class: levelClass(level) })),
      }),
      content.legendMore,
    ],
  });
}

/** The status line for a square, from the date and count it carries. */
function statusFor(day: HTMLElement): string {
  return dayStatus({ date: String(day.dataset.date), count: Number(day.dataset.count) });
}

/**
 * Wire the grid's hover and keyboard behaviour (thin; the logic is in
 * src/activity/calendar.ts):
 *   - hovering or focusing a day writes its detail to the status line, and
 *     leaving the grid restores the idle text (or the focused day's detail);
 *   - roving tabindex: the grid is ONE tab stop (the newest day). Inside it,
 *     arrows move a day (up/down) or a week (left/right) and Home/End jump to
 *     the ends, so keyboard users don't tab through ~371 squares.
 */
export function bindCalendar(grid: HTMLElement, status: HTMLElement, idle: string): void {
  const days = [...grid.querySelectorAll<HTMLElement>("[data-date]")];
  const show = (text: string): void => {
    if (status.textContent !== text) {
      status.textContent = text;
    }
  };
  const focusedDay = (): HTMLElement | undefined => days.find((day) => day === document.activeElement);
  const dayOf = (target: EventTarget | null): HTMLElement | undefined =>
    target instanceof HTMLElement && target.dataset.date !== undefined ? target : undefined;

  const makeTabStop = (day: HTMLElement): void => {
    for (const other of days) {
      other.setAttribute("tabindex", other === day ? "0" : "-1");
    }
  };

  const last = days.at(-1);
  if (last) {
    makeTabStop(last);
  }

  grid.addEventListener("pointerover", (event) => {
    const day = dayOf(event.target);
    if (day) {
      show(statusFor(day));
    }
  });
  grid.addEventListener("pointerleave", () => {
    const focused = focusedDay();
    show(focused ? statusFor(focused) : idle);
  });
  grid.addEventListener("focusin", (event) => {
    const day = dayOf(event.target);
    if (day) {
      makeTabStop(day);
      show(statusFor(day));
    }
  });
  grid.addEventListener("focusout", (event) => {
    if (!(event.relatedTarget instanceof Node && grid.contains(event.relatedTarget))) {
      show(idle);
    }
  });
  grid.addEventListener("keydown", (event) => {
    const current = dayOf(event.target);
    if (!current) {
      return;
    }
    const next = nextDayIndex(days.indexOf(current), event.key, days.length);
    if (next === null) {
      return;
    }
    event.preventDefault();
    days[next]?.focus();
  });
}

/**
 * The contribution calendar: 53 Sunday-first columns × 7 rows, filled column
 * by column, inside a box that scrolls sideways on narrow screens; then the
 * legend. The grid is `role="img"` named by a summary of the year, and it
 * drives `status` (the aria-live line rendered in the section head).
 */
export function renderContributionCalendar(
  weeks: ContributionWeek[],
  total: number,
  status: HTMLElement,
  content: ActivityContent,
): HTMLElement {
  const slots = calendarColumns(weeks).flat();
  const days = weeks.flat();
  const grid = el("div", {
    class: "cal",
    attrs: { role: "img", "aria-label": calendarSummary(total, days), "data-testid": "contribution-grid" },
    children: slots.map(renderSlot),
  });
  bindCalendar(grid, status, content.statusIdle);
  return el("div", {
    class: "cal-wrap",
    children: [el("div", { class: "cal-scroll", children: [grid] }), renderCalendarLegend(content)],
  });
}
