import { toDate } from "./todo";
import type { CountdownDate } from "./types";

/** A date to show. `days`: from today, negative once it has passed. */
export interface Upcoming extends CountdownDate {
  days: number;
}

/** Rounded, because a day is 23 or 25 hours long when the clocks change. */
export const daysBetween = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);

/** The nearest first, then the ones that have passed, latest first. `now`: today, YYYY-MM-DD. */
export const upcoming = (dates: CountdownDate[], now: string): Upcoming[] =>
  dates
    .filter((d) => d.day)
    .map((d) => ({ ...d, days: daysBetween(now, d.day) }))
    .sort(
      (a, b) =>
        Number(a.days < 0) - Number(b.days < 0) ||
        Math.abs(a.days) - Math.abs(b.days),
    );

/** What goes after the number of days. */
export const unitOf = (days: number) =>
  `${Math.abs(days) === 1 ? "day" : "days"}${days < 0 ? " ago" : ""}`;

/** Days, hours, minutes and seconds until the day starts. */
export function timeLeft(day: string, now: Date) {
  const seconds = Math.ceil((toDate(day).getTime() - now.getTime()) / 1000);
  return [
    Math.floor(seconds / 86_400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ];
}
