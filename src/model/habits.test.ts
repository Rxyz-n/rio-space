import { describe, expect, it } from "vitest";

import {
  currentHabit,
  lastDays,
  plantStage,
  runs,
  streak,
  toggleDay,
  weekday,
  weekGrid,
} from "./habits";

const TODAY = "2026-03-02";

describe("streak", () => {
  it.each([
    ["nothing done", [], 0],
    ["only today", [TODAY], 1],
    ["today not done yet", ["2026-02-28", "2026-03-01"], 2],
    [
      "up to today, over the end of a month",
      ["2026-02-28", "2026-03-01", TODAY],
      3,
    ],
    ["a day missed", ["2026-02-27", "2026-03-01", TODAY], 2],
    ["yesterday missed", ["2026-02-27", "2026-02-28"], 0],
  ])("%s", (_, days, count) => {
    expect(streak({ days }, TODAY)).toBe(count);
  });
});

it("toggleDay: adds in order, and takes away", () => {
  const days = ["2026-02-27", TODAY];
  const added = toggleDay(days, "2026-03-01");
  expect(added).toEqual(["2026-02-27", "2026-03-01", TODAY]);
  expect(toggleDay(added, "2026-03-01")).toEqual(days);
});

it("lastDays: today last", () => {
  expect(lastDays(TODAY, 3)).toEqual(["2026-02-28", "2026-03-01", TODAY]);
});

it("weekday: from Monday, before and after the day it counts from", () => {
  expect(weekday(TODAY)).toBe(0);
  expect(weekday("2026-12-24")).toBe(3);
  expect(weekday("2023-12-31")).toBe(6);
});

it("runs: days that follow each other", () => {
  const days = ["a", "b", "c", "d", "e"];
  expect(runs(days, ["a", "c", "d", "before"])).toEqual([
    { start: 0, length: 1 },
    { start: 2, length: 2 },
  ]);
  expect(runs(days, [])).toEqual([]);
});

it("plantStage: grows at 1, 3, 7 and 21 days", () => {
  expect([0, 1, 2, 3, 6, 7, 20, 21].map(plantStage)).toEqual([
    "seed",
    "sprout",
    "sprout",
    "leaves",
    "leaves",
    "bud",
    "bud",
    "flower",
  ]);
});

it("currentHabit: the chosen one, or the first", () => {
  const habits = ["a", "b"].map((id) => ({ id, title: id, days: [] }));
  expect(currentHabit({ habits, current: "b" })?.id).toBe("b");
  expect(currentHabit({ habits, current: "deleted" })?.id).toBe("a");
  expect(currentHabit({ habits: [], current: "" })).toBeUndefined();
});

describe("weekGrid", () => {
  it("fills the width, and fits the height", () => {
    for (const [w, h] of [
      [138, 150],
      [266, 150],
      [295, 108],
    ]) {
      const { weeks, size } = weekGrid(w, h, 3, 20);
      expect(weeks * (size + 3) - 3).toBeCloseTo(w);
      expect(7 * (size + 3) - 3).toBeLessThanOrEqual(h);
      expect(size).toBeLessThanOrEqual(20);
    }
  });

  it("has no squares without room for them", () => {
    expect(weekGrid(200, 30, 3, 20).weeks).toBe(0);
    expect(weekGrid(0, 200, 3, 20).weeks).toBe(0);
  });
});
