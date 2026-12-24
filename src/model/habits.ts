import { addDays, daysBetween } from "./todo";
import type { CardData, Habit } from "./types";

/** Days in a row up to today. Today not being done yet doesn't end them. */
export function streak({ days }: Pick<Habit, "days">, today: string) {
  const done = new Set(days);
  let day = done.has(today) ? today : addDays(today, -1);
  let count = 0;
  for (; done.has(day); day = addDays(day, -1)) count++;
  return count;
}

/** The days with this one marked, or no longer marked. They stay in order. */
export const toggleDay = (days: string[], day: string) =>
  days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort();

/** The last `count` days, today last. */
export const lastDays = (today: string, count: number) =>
  Array.from({ length: count }, (_, i) => addDays(today, i - count + 1));

/** Position of a day in its week, from 0 for Monday. 2024-01-01 was one. */
export const weekday = (day: string) =>
  ((daysBetween("2024-01-01", day) % 7) + 7) % 7;

/** Where the done days that follow each other start among `days`, and how many they are. */
export function runs(days: string[], done: string[]) {
  const found: { start: number; length: number }[] = [];
  days.forEach((day, i) => {
    if (!done.includes(day)) return;
    const last = found.at(-1);
    if (last && last.start + last.length === i) last.length++;
    else found.push({ start: i, length: 1 });
  });
  return found;
}

export type PlantStage = "seed" | "sprout" | "leaves" | "bud" | "flower";
/** How far a plant has grown after so many days in a row. */
export const plantStage = (count: number): PlantStage =>
  count >= 21
    ? "flower"
    : count >= 7
      ? "bud"
      : count >= 3
        ? "leaves"
        : count > 0
          ? "sprout"
          : "seed";

/** The habit the "grid" look shows: the chosen one, or the first. */
export const currentHabit = ({
  habits,
  current,
}: Pick<CardData["habits"], "habits" | "current">): Habit | undefined =>
  habits.find((h) => h.id === current) ?? habits[0];

/** Columns of squares that fill a box of w × h px from side to side, one a week, and the side of a square: at most `max`, and small enough for the seven days to fit. */
export function weekGrid(w: number, h: number, gap: number, max: number) {
  const fits = Math.min(max, (h + gap) / 7 - gap);
  if (w <= 0 || fits < 4) return { weeks: 0, size: 0 };
  const weeks = Math.ceil((w + gap) / (fits + gap));
  return { weeks, size: (w + gap) / weeks - gap };
}
