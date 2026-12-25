import type { Card } from "@/model/types";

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
