import { afterEach, describe, expect, it } from "vitest";
import { siteConfig } from "../../../src/config.js";
import {
  bindCalendar,
  levelClass,
  renderCalendarLegend,
  renderContributionCalendar,
  renderSlot,
} from "../../../src/sections/contribution-calendar.js";
import { activityFixture } from "../helpers.js";

const content = siteConfig.activity;
const IDLE = "Hover a day for detail";

function mount() {
  const status = document.createElement("p");
  status.textContent = IDLE;
  const wrap = renderContributionCalendar(activityFixture().weeks, 1152, status, content);
  document.body.append(status, wrap);
  const grid = wrap.querySelector<HTMLElement>('[data-testid="contribution-grid"]')!;
  const days = [...grid.querySelectorAll<HTMLElement>("[data-date]")];
  return { status, wrap, grid, days };
}

function key(target: HTMLElement, name: string): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("renderSlot", () => {
  it("renders a real day with its level, date and count, focusable from script", () => {
    const day = renderSlot({ date: "2026-12-13", count: 6, level: 2 });
    expect(day.className).toBe("cal__day cal__day--l2");
    expect(day.dataset.date).toBe("2026-12-13");
    expect(day.dataset.count).toBe("6");
    expect(day.getAttribute("tabindex")).toBe("-1");
  });

  it("renders padding as an empty, non-focusable placeholder", () => {
    const pad = renderSlot(null);
    expect(pad.className).toBe("cal__day cal__day--pad");
    expect(pad.hasAttribute("tabindex")).toBe(false);
    expect(pad.dataset.date).toBeUndefined();
  });

  it("names a class per level", () => {
    expect(levelClass(0)).toBe("cal__day cal__day--l0");
    expect(levelClass(4)).toBe("cal__day cal__day--l4");
  });
});

describe("renderCalendarLegend", () => {
  it("reads less, five decorative swatches, more", () => {
    const legend = renderCalendarLegend(content);
    expect(legend.textContent).toBe("lessmore");
    const swatches = legend.querySelector(".cal-legend__swatches");
    expect(swatches?.getAttribute("aria-hidden")).toBe("true");
    expect([...(swatches?.children ?? [])].map((s) => s.className)).toEqual(([0, 1, 2, 3, 4] as const).map(levelClass));
  });
});

describe("renderContributionCalendar", () => {
  it("is a role=img grid named by a summary, filled column by column with padding", () => {
    const { grid, days, wrap } = mount();
    expect(grid.getAttribute("role")).toBe("img");
    expect(grid.getAttribute("aria-label")).toBe(
      "Contribution calendar: 1,152 contributions from Thu 10 Dec 2026 to Mon 14 Dec 2026",
    );
    expect(grid.children).toHaveLength(14);
    expect(grid.querySelectorAll(".cal__day--pad")).toHaveLength(9);
    expect(days.map((d) => d.dataset.date)).toEqual([
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
      "2026-12-14",
    ]);
    expect(wrap.querySelector(".cal-scroll > .cal")).toBe(grid);
    expect(wrap.querySelector(".cal-legend")).not.toBeNull();
  });

  it("makes the newest day the grid's single tab stop", () => {
    const { days } = mount();
    expect(days.map((d) => d.getAttribute("tabindex"))).toEqual(["-1", "-1", "-1", "-1", "0"]);
  });
});

describe("bindCalendar: hover", () => {
  it("shows a hovered day's detail and restores the idle text on leaving", () => {
    const { status, grid, days } = mount();
    days[3]!.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(status.textContent).toBe("6 contributions · Sun 13 Dec 2026");
    days[1]!.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(status.textContent).toBe("1 contribution · Fri 11 Dec 2026");
    days[0]!.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(status.textContent).toBe("No contributions · Thu 10 Dec 2026");
    grid.dispatchEvent(new Event("pointerleave"));
    expect(status.textContent).toBe(IDLE);
  });

  it("ignores hovering the padding", () => {
    const { status, grid } = mount();
    grid.querySelector<HTMLElement>(".cal__day--pad")!.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(status.textContent).toBe(IDLE);
  });

  it("falls back to the focused day when the pointer leaves", () => {
    const { status, grid, days } = mount();
    days[4]!.focus();
    days[0]!.dispatchEvent(new Event("pointerover", { bubbles: true }));
    grid.dispatchEvent(new Event("pointerleave"));
    expect(status.textContent).toBe("25 contributions · Mon 14 Dec 2026");
  });
});

describe("bindCalendar: keyboard", () => {
  it("focus behaves like hover and moves the tab stop", () => {
    const { status, days } = mount();
    days[2]!.focus();
    expect(status.textContent).toBe("4 contributions · Sat 12 Dec 2026");
    expect(days.map((d) => d.getAttribute("tabindex"))).toEqual(["-1", "-1", "0", "-1", "-1"]);
  });

  it("moves by day with up/down and by week with left/right", () => {
    const { days } = mount();
    days[4]!.focus();
    expect(key(days[4]!, "ArrowUp").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(days[3]);
    key(days[3]!, "ArrowLeft");
    expect(document.activeElement).toBe(days[3]);
    key(days[3]!, "Home");
    expect(document.activeElement).toBe(days[0]);
    key(days[0]!, "ArrowRight");
    expect(document.activeElement).toBe(days[0]);
    key(days[0]!, "ArrowDown");
    expect(document.activeElement).toBe(days[1]);
    key(days[1]!, "End");
    expect(document.activeElement).toBe(days[4]);
  });

  it("leaves other keys alone", () => {
    const { days } = mount();
    days[4]!.focus();
    expect(key(days[4]!, "Tab").defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(days[4]);
  });

  it("ignores keys that don't come from a day", () => {
    const { grid } = mount();
    expect(key(grid, "ArrowUp").defaultPrevented).toBe(false);
  });

  it("restores the idle text when focus leaves the grid, not when it moves inside", () => {
    const { status, days } = mount();
    const outside = document.createElement("button");
    document.body.append(outside);
    days[4]!.focus();
    days[3]!.focus();
    expect(status.textContent).toBe("6 contributions · Sun 13 Dec 2026");
    outside.focus();
    expect(status.textContent).toBe(IDLE);
  });

  it("tolerates an empty grid", () => {
    const grid = document.createElement("div");
    const status = document.createElement("p");
    expect(() => bindCalendar(grid, status, IDLE)).not.toThrow();
  });
});
