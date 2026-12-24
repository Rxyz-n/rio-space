import type { Priority, Task, TodoFilter } from "./types";

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];
const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];
/** Days from today. */
const NEAR: Record<string, number> = {
  today: 0,
  tomorrow: 1,
  tmr: 1,
  yesterday: -1,
};

// ---- Days, written YYYY-MM-DD so that they compare as text ----

export const toDay = (d: Date) =>
  [
    String(d.getFullYear()).padStart(4, "0"),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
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

/** Position of the name that starts with `text`, which needs at least 3 letters: "sun", "sept". */
const indexOfName = (names: string[], text: string) =>
  text.length < 3 ? -1 : names.findIndex((name) => name.startsWith(text));

/** `month` counts from 1. Without a year, the next time that date comes. "" if there is no such date. */
function dayOf(
  d: string,
  month: number,
  year: string | undefined,
  now: string,
) {
  const build = (y: number) =>
    [
      String(y).padStart(4, "0"),
      String(month).padStart(2, "0"),
      d.padStart(2, "0"),
    ].join("-");
  let day = build(Number(year ?? now.slice(0, 4)));
  if (!year && day < now) day = build(Number(now.slice(0, 4)) + 1);
  return isDay(day) ? day : "";
}

/** Ways to write a date after "@". Each gets the groups of its pattern and today, and returns "" if they aren't a date. */
const DATES: [RegExp, (groups: string[], now: string) => string][] = [
  // 25/12, 25/12/2026
  [
    /(?:^|\s)@\s?(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?(?=\s|$)/,
    ([d, m, y], now) => dayOf(d, Number(m), y, now),
  ],
  // 25 Dec, 25 December 2026
  [
    /(?:^|\s)@\s?(\d{1,2}) ?([a-z]+)(?: (\d{4}))?(?=\s|$)/i,
    ([d, m, y], now) =>
      dayOf(d, indexOfName(MONTHS, m.toLowerCase()) + 1, y, now),
  ],
  // Dec 25, December 25 2026
  [
    /(?:^|\s)@\s?([a-z]+) (\d{1,2})(?: (\d{4}))?(?=\s|$)/i,
    ([m, d, y], now) =>
      dayOf(d, indexOfName(MONTHS, m.toLowerCase()) + 1, y, now),
  ],
  // today, tomorrow, Sunday
  [
    /(?:^|\s)@\s?([a-z]+)(?=\s|$)/i,
    ([text], now) => {
      const word = text.toLowerCase();
      if (Object.hasOwn(NEAR, word)) return addDays(now, NEAR[word]);
      const weekday = indexOfName(WEEKDAYS, word);
      if (weekday < 0) return "";
      // The next one, never today.
      return addDays(now, ((weekday - toDate(now).getDay() + 6) % 7) + 1);
    },
  ],
];

/** Reads a task as typed: "!1" to "!3" is its priority ("!" alone is 1), "@" its date. What isn't understood, like "@home", stays in the title. */
export function parseTask(
  text: string,
  now: string,
): Pick<Task, "title" | "priority" | "due"> {
  let title = text;
  let priority: Priority = 0;
  let due = "";
  const mark = /(?:^|\s)!([1-3]?)(?=\s|$)/.exec(title);
  if (mark) {
    priority = Number(mark[1] || 1) as Priority;
    title = title.replace(mark[0], "");
  }
  for (const [pattern, read] of DATES) {
    const found = pattern.exec(title);
    due = found ? read(found.slice(1), now) : "";
    if (!due) continue;
    title = title.replace(found![0], "");
    break;
  }
  return { title: title.trim().replace(/\s+/g, " "), priority, due };
}

const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const weekdayName = new Intl.DateTimeFormat("en-US", { weekday: "long" });

/** The task as the user would type it, to edit it. */
export const taskText = ({ title, priority, due }: Task) =>
  [title, priority && `!${priority}`, due && `@${fullDate.format(toDate(due))}`]
    .filter(Boolean)
    .join(" ");

/** "Today", "Sunday" for the coming days, "1 Jan 2027" for another year. */
export function dueLabel(due: string, now: string) {
  if (due === now) return "Today";
  if (due === addDays(now, 1)) return "Tomorrow";
  if (due === addDays(now, -1)) return "Yesterday";
  const date = toDate(due);
  if (due > now && due < addDays(now, 7)) return weekdayName.format(date);
  const sameYear = due.slice(0, 4) === now.slice(0, 4);
  return (sameYear ? shortDate : fullDate).format(date);
}

/** "3 days late", or "" when it isn't late. */
export function lateLabel(due: string, now: string) {
  if (!due || due >= now) return "";
  const days = daysBetween(due, now);
  return days === 1 ? "1 day late" : `${days} days late`;
}

/** Color of a task's ticket: "" is gray. Done is gray. Then the priority: 1 is alert, 2 warning, 3 accent. Without one, the date: late or today is alert, tomorrow warning, later accent, none gray. */
export function ticketTone(
  { priority, due, done }: Pick<Task, "priority" | "due" | "done">,
  now: string,
): "alert" | "warning" | "accent" | "" {
  if (done) return "";
  if (priority) return (["alert", "warning", "accent"] as const)[priority - 1];
  if (!due) return "";
  if (due <= now) return "alert";
  return due === addDays(now, 1) ? "warning" : "accent";
}

export const matches = (
  { done, due }: Pick<Task, "done" | "due">,
  filter: TodoFilter,
  now: string,
) =>
  ({
    all: true,
    open: !done,
    today: !done && !!due && due <= now,
    done,
  })[filter];

/** Most pressing first: by priority, then by date. Tasks without one come after, and done tasks last. */
export const byUrgency = (a: Task, b: Task) =>
  Number(a.done) - Number(b.done) ||
  (a.priority || 4) - (b.priority || 4) ||
  (a.due || "9999-99").localeCompare(b.due || "9999-99");
