import { describe, expect, it } from "vitest";
import {
  calendarColumns,
  calendarSummary,
  contributionPhrase,
  DAYS_PER_WEEK,
  dayStatus,
  formatCount,
  formatDay,
  nextDayIndex,
  weekdayIndex,
} from "../../../src/activity/calendar.js";
import { contributionWeeks } from "../../../src/github-activity.generated.js";
import { activityFixture } from "../helpers.js";

describe("weekdayIndex", () => {
  it("puts Sunday at the top and Saturday at the bottom", () => {
    expect(weekdayIndex("2026-12-13")).toBe(0);
    expect(weekdayIndex("2026-12-19")).toBe(6);
  });
});

describe("calendarColumns", () => {
  it("pads a partial first week at the top and a partial last week at the bottom", () => {
    const [first, last] = calendarColumns(activityFixture().weeks);
    expect(first?.map((slot) => slot?.date ?? null)).toEqual([
      null,
      null,
      null,
      null,
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
    ]);
    expect(last?.map((slot) => slot?.date ?? null)).toEqual(["2026-12-13", "2026-12-14", null, null, null, null, null]);
  });

  it("lays the baked year out as 53 full columns", () => {
    const columns = calendarColumns(contributionWeeks);
    expect(columns).toHaveLength(53);
    for (const column of columns) {
      expect(column).toHaveLength(DAYS_PER_WEEK);
    }
    expect(columns.flat().filter(Boolean)).toHaveLength(contributionWeeks.flat().length);
  });

  it("is empty without weeks", () => {
    expect(calendarColumns([])).toEqual([]);
  });
});

describe("wording", () => {
  it("formats counts the en-GB way", () => {
    expect(formatCount(1152)).toBe("1,152");
    expect(formatCount(11)).toBe("11");
  });

  it("formats a day as the status line shows it", () => {
    expect(formatDay("2026-12-13")).toBe("Sun 13 Dec 2026");
    expect(formatDay("2026-01-05")).toBe("Mon 5 Jan 2026");
  });

  it.each([
    [0, "No contributions"],
    [1, "1 contribution"],
    [6, "6 contributions"],
    [1200, "1,200 contributions"],
  ])("%i → %s", (count, phrase) => {
    expect(contributionPhrase(count)).toBe(phrase);
  });

  it("joins the count and the date", () => {
    expect(dayStatus({ date: "2026-12-13", count: 6 })).toBe("6 contributions · Sun 13 Dec 2026");
    expect(dayStatus({ date: "2026-12-14", count: 1 })).toBe("1 contribution · Mon 14 Dec 2026");
    expect(dayStatus({ date: "2026-12-15", count: 0 })).toBe("No contributions · Tue 15 Dec 2026");
  });

  it("summarises the year for the grid's accessible name", () => {
    const days = activityFixture().weeks.flat();
    expect(calendarSummary(1152, days)).toBe(
      "Contribution calendar: 1,152 contributions from Thu 10 Dec 2026 to Mon 14 Dec 2026",
    );
    expect(calendarSummary(0, [])).toBe("Contribution calendar: no contributions");
  });
});

describe("nextDayIndex", () => {
  it.each([
    ["ArrowUp", 10, 9],
    ["ArrowDown", 10, 11],
    ["ArrowLeft", 10, 3],
    ["ArrowRight", 10, 17],
    ["Home", 10, 0],
    ["End", 10, 19],
  ])("%s from %i → %i", (key, from, to) => {
    expect(nextDayIndex(from, key, 20)).toBe(to);
  });

  it("stays put at the edges", () => {
    expect(nextDayIndex(0, "ArrowUp", 20)).toBe(0);
    expect(nextDayIndex(3, "ArrowLeft", 20)).toBe(3);
    expect(nextDayIndex(19, "ArrowDown", 20)).toBe(19);
    expect(nextDayIndex(15, "ArrowRight", 20)).toBe(15);
  });

  it("ignores other keys", () => {
    expect(nextDayIndex(5, "Enter", 20)).toBeNull();
    expect(nextDayIndex(5, "a", 20)).toBeNull();
  });
});
