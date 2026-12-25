import { describe, expect, it } from "vitest";

import type { Card } from "@/model/types";
import { calendarItems, isLate } from "./model";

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
