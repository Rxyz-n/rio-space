import { two } from "./index";

export const HOUR = 3_600_000;

// ---- Days, written YYYY-MM-DD so that they compare as text ----

export const toDay = (d: Date) =>
  [
    String(d.getFullYear()).padStart(4, "0"),
    two(d.getMonth() + 1),
    two(d.getDate()),
  ].join("-");

export const toDate = (day: string) => new Date(`${day}T00:00`);

export const isDay = (v: unknown): v is string =>
  typeof v === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  !Number.isNaN(toDate(v).getTime()) &&
  toDay(toDate(v)) === v;

export const addDays = (day: string, n: number) => {
  const d = toDate(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
};

/** Days from one day to another. Rounded, because a day is 23 or 25 hours long when the clocks change. */
export const daysBetween = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);

export const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** The same day in another month, or the last one of a month too short for it. */
export function addMonths(day: string, n: number) {
  const d = toDate(day);
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0);
  last.setDate(Math.min(d.getDate(), last.getDate()));
  return toDay(last);
}

/** The days of whole weeks, Monday first, that cover a month: as many weeks as it needs, unless given. `month` counts from 0 and may go past either end of the year. */
export function monthDays(year: number, month: number, weeks?: number) {
  const blanks = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  return Array.from(
    { length: (weeks ?? Math.ceil((blanks + days) / 7)) * 7 },
    (_, i) => toDay(new Date(year, month, i - blanks + 1)),
  );
}
