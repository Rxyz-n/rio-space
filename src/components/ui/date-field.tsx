import type { TargetedKeyboardEvent } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";

import { addMonths, monthDays, WEEKDAYS } from "@/model/calendar";
import { addDays, toDate, toDay } from "@/model/todo";
import { clsx } from "@/utils";
import { Icon } from "./icon";
import { IconButton } from "./icon-button";
import { Popover } from "./popover";

const fieldFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dayFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "full" });
const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});
const shortMonthFormat = new Intl.DateTimeFormat("en-US", { month: "short" });

interface Props {
  label: string;
  /** YYYY-MM-DD, "" until chosen. */
  value: string;
  onChange: (day: string) => void;
}

/** A row that shows a date and opens a calendar to pick it from. It can be changed but not cleared. */
export function DateField({ label, value, onChange }: Props) {
  const today = toDay(new Date());
  /** The day the arrow keys are on; the calendar shows its month. */
  const [at, setAt] = useState(value || today);
  /** Choosing a month instead of a day. */
  const [months, setMonths] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  /** Set when the focus has to follow `at`. */
  const follow = useRef(false);
  useLayoutEffect(() => {
    if (follow.current)
      grid.current!.querySelector<HTMLElement>("[tabindex='0']")!.focus();
    follow.current = false;
  }, [at, months]);

  const date = toDate(at);
  const year = date.getFullYear();
  const month = date.getMonth();
  const step = (n: number) => setAt(addMonths(at, months ? n * 12 : n));
  const onKeyDown = (e: TargetedKeyboardEvent<HTMLElement>) => {
    const move = months ? addMonths : addDays;
    const row = months ? 3 : 7;
    const page = months || e.shiftKey ? 12 : 1;
    const column = months ? month % 3 : (date.getDay() + 6) % 7;
    const next = {
      ArrowLeft: move(at, -1),
      ArrowRight: move(at, 1),
      ArrowUp: move(at, -row),
      ArrowDown: move(at, row),
      PageUp: addMonths(at, -page),
      PageDown: addMonths(at, page),
      Home: move(at, -column),
      End: move(at, row - 1 - column),
    }[e.key];
    if (!next) return;
    e.preventDefault();
    if (next === at) return;
    follow.current = true;
    setAt(next);
  };
  /** `key` is a day, or the first 7 characters of one for a month. */
  const cell = (key: string) => ({
    key,
    type: "button" as const,
    tabIndex: at.startsWith(key) ? 0 : -1,
    // The browser focuses it when the calendar opens.
    autofocus: at.startsWith(key),
    "aria-pressed": value.startsWith(key),
    "aria-current": today.startsWith(key) ? ("date" as const) : undefined,
  });
  return (
    <Popover
      label={value ? `${label}: ${dayFormat.format(toDate(value))}` : label}
      trigger={
        <>
          <Icon name="calendar" />
          <span class={clsx(value && "text-ink")}>
            {value ? fieldFormat.format(toDate(value)) : "Pick a date"}
          </span>
        </>
      }
      triggerClass="flex h-7 w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-2 text-dim tabular-nums hover:bg-line/50 active:bg-line [&:has(+:popover-open)]:bg-line focus-ring -outline-offset-2"
      class="w-[250px] px-3 pt-2 pb-3"
      beside
      onOpen={() => {
        setAt(value || today);
        setMonths(false);
      }}
    >
      {(close) => (
        <>
          <div class="mb-1 flex items-center">
            <button
              type="button"
              class="mr-auto -ml-px flex h-7 cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent pr-1 pl-2 font-semibold hover:bg-field active:bg-line focus-ring [&>svg]:text-dim"
              title={months ? "Back to days" : "Choose a month"}
              onClick={() => setMonths(!months)}
            >
              <span aria-live="polite">
                {months ? year : monthFormat.format(date)}
              </span>
              <Icon name={months ? "up" : "down"} />
            </button>
            <IconButton
              icon="left"
              label={months ? "Previous year" : "Previous month"}
              onClick={() => step(-1)}
            />
            <IconButton
              icon="right"
              label={months ? "Next year" : "Next month"}
              onClick={() => step(1)}
            />
          </div>
          {months ? (
            <div
              ref={grid}
              class="grid h-54 grid-cols-3 grid-rows-4 gap-1 pt-1"
            >
              {Array.from({ length: 12 }, (_, i) => {
                const first = new Date(year, i, 1);
                return (
                  <button
                    {...cell(toDay(first).slice(0, 7))}
                    class={CELL}
                    aria-label={monthFormat.format(first)}
                    onKeyDown={onKeyDown}
                    onClick={() => {
                      follow.current = true;
                      setAt(addMonths(at, i - month));
                      setMonths(false);
                    }}
                  >
                    {shortMonthFormat.format(first)}
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              ref={grid}
              class="grid h-54 grid-cols-7 grid-rows-[24px_repeat(6,32px)]"
            >
              {WEEKDAYS.map((name) => (
                <span
                  key={name}
                  class="grid place-items-center text-xs text-dim"
                >
                  {name}
                </span>
              ))}
              {/* Always six weeks, so nothing moves from one month to the next. */}
              {monthDays(year, month, 6).map((day) => {
                const d = toDate(day);
                return (
                  <button
                    {...cell(day)}
                    class={clsx(CELL, d.getMonth() !== month && "text-dim")}
                    aria-label={dayFormat.format(d)}
                    onKeyDown={onKeyDown}
                    onClick={() => {
                      close();
                      if (day !== value) onChange(day);
                    }}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </Popover>
  );
}

/** A day or a month: outlined when it is the current one, filled when it is the chosen one. */
const CELL =
  "cursor-pointer rounded-md border-0 bg-transparent p-0 tabular-nums hover:bg-field active:bg-line aria-[current]:inset-ring aria-[current]:inset-ring-dim aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-on-accent aria-pressed:inset-ring-0 aria-pressed:hover:bg-accent/90 focus-ring outline-offset-1";
