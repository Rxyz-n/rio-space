import { describe, expect, it } from "vitest";

import { addMonths, calendarItems, isLate, monthDays } from "./calendar";
import type { Card } from "./types";

const task = (id: string, due: string, done = false) => ({
  id,
  title: id,
  priority: 0,
  due,
  done,
});
const CARDS = [
  { id: "clock", type: "clock", data: {} },
  {
    id: "todo",
    type: "todo",
    data: {
      tasks: [
        task("later", "2026-12-26"),
        task("no date", ""),
        task("done", "2026-12-24", true),
        task("late", "2026-12-22"),
      ],
    },
  },
  {
    id: "countdown",
    type: "countdown",
    data: {
      dates: [
        { id: "christmas", title: "Christmas", day: "2026-12-25" },
        { id: "not chosen", title: "Trip", day: "" },
        { id: "passed", title: "", day: "2026-12-01" },
      ],
    },
  },
] as unknown as Card[];

describe("calendarItems", () => {
  const items = calendarItems(CARDS);

  it("takes open tasks and countdowns with a date, earliest first", () => {
    expect(items.map((i) => [i.cardId, i.id, i.title])).toEqual([
      ["countdown", "passed", "Countdown"],
      ["todo", "late", "late"],
      ["countdown", "christmas", "Christmas"],
      ["todo", "later", "later"],
    ]);
  });

  it("only calls tasks late", () => {
    const late = items.filter((i) => isLate(i, "2026-12-24"));
    expect(late.map((i) => i.id)).toEqual(["late"]);
  });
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
