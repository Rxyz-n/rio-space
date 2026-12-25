import { describe, expect, it } from "vitest";

import { addMonths, isDay, monthDays } from "./date";

it("isDay: only real dates", () => {
  expect(isDay("2028-02-29")).toBe(true);
  for (const v of ["2026-02-29", "2026-13-01", "2026-1-1", "", 5, null])
    expect(isDay(v)).toBe(false);
});

describe("addMonths", () => {
  it("keeps the day, or takes the last one of a shorter month", () => {
    expect(addMonths("2026-12-24", 1)).toBe("2027-01-24");
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2027-01-31", -2)).toBe("2026-11-30");
    expect(addMonths("2028-02-29", 12)).toBe("2029-02-28");
  });
});

describe("monthDays", () => {
  it("fills the weeks with the days around the month", () => {
    const days = monthDays(2026, 11);
    expect([days.length, days[0], days[34]]).toEqual([
      35,
      "2026-11-30",
      "2027-01-03",
    ]);
  });

  it("has 4 to 6 weeks, also past the end of the year", () => {
    expect(monthDays(2027, 1)).toHaveLength(28);
    expect(monthDays(2026, 7)).toHaveLength(42);
    expect(monthDays(2027, 1, 6)).toHaveLength(42);
    expect(monthDays(2026, 12)).toEqual(monthDays(2027, 0));
  });
});
