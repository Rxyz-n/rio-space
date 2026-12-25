import { describe, expect, it } from "vitest";

import type { CountdownDate } from "@/model/types";
import { timeLeft, unitOf, upcoming } from "./model";

const NOW = "2026-12-18";
const date = (day: string): CountdownDate => ({
  id: day,
  title: "Event",
  day,
});

describe("upcoming", () => {
  it("puts the nearest first, then the past ones, latest first", () => {
    const days = ["2026-12-01", "2027-02-06", "", "2026-12-15", NOW];
    expect(upcoming(days.map(date), NOW).map((e) => [e.day, e.days])).toEqual([
      [NOW, 0],
      ["2027-02-06", 50],
      ["2026-12-15", -3],
      ["2026-12-01", -17],
    ]);
  });
});

it("unitOf", () => {
  expect([0, 1, 2, -1, -3].map(unitOf)).toEqual([
    "days",
    "day",
    "days",
    "day ago",
    "days ago",
  ]);
});

describe("timeLeft", () => {
  it.each([
    [new Date(2026, 11, 18, 20, 35, 51), [49, 3, 24, 9]],
    [new Date(2027, 1, 5, 0, 0, 0), [1, 0, 0, 0]],
    // Ticks come a few milliseconds after the second.
    [new Date(2027, 1, 5, 23, 59, 59, 5), [0, 0, 0, 1]],
  ])("counts to midnight from %s", (now, parts) => {
    expect(timeLeft("2027-02-06", now)).toEqual(parts);
  });
});
