import { toDate, toDay } from "./todo";
import type { Card } from "./types";

/** A task's due date or a countdown's date, as shown on a calendar. */
export interface CalendarItem {
  /** Of the task or the date. */
  id: string;
  cardId: string;
  type: "todo" | "countdown";
  title: string;
  /** YYYY-MM-DD */
  day: string;
}

/** The open tasks and the countdowns of a page that have a date, earliest first. */
export const calendarItems = (cards: Card[]): CalendarItem[] =>
  cards
    .flatMap((card): CalendarItem[] => {
      const from = (id: string, title: string, day: string) => ({
        id,
        cardId: card.id,
        type: card.type as CalendarItem["type"],
        title,
        day,
      });
      if (card.type === "todo")
        return card.data.tasks
          .filter((t) => t.due && !t.done)
          .map((t) => from(t.id, t.title, t.due));
      if (card.type === "countdown")
        return card.data.dates
          .filter((d) => d.day)
          .map((d) => from(d.id, d.title || "Countdown", d.day));
      return [];
    })
    .sort((a, b) => a.day.localeCompare(b.day));

/** Whether a task is late. Countdowns only pass. */
export const isLate = ({ type, day }: CalendarItem, now: string) =>
  type === "todo" && day < now;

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
