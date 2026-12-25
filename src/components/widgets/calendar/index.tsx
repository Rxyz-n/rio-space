import { useState } from "preact/hooks";

import { ScrollList } from "@/components/shared/list-parts";
import { CardIconButton, Message } from "@/components/shared/message";
import {
  ALERT,
  EMPTY_LIST,
  ONE_LINE,
  PAGE_COLORS,
  SECONDARY,
  TRIM,
  TRIM_START,
} from "@/components/shared/styles";
import { Icon } from "@/components/ui/icon";
import { Popover } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { dueLabel, lateLabel } from "@/components/widgets/todo/model";
import { useDoc } from "@/hooks/use-doc";
import { useNow } from "@/hooks/use-now";
import { useSize } from "@/hooks/use-size";
import { writeData } from "@/store/actions";
import { clsx } from "@/utils";
import { monthDays, toDate, toDay, WEEKDAYS } from "@/utils/date";
import type { CalendarItem } from "./model";
import { calendarItems, isLate } from "./model";

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});
/** For narrow cards. */
const shortMonthFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** Where the list goes, if the card has room for it, and the size of the text in px. */
function layoutOf(w: number, h: number) {
  const beside = w >= 330 && h >= 150 && w >= h * 1.5;
  const below = !beside && h >= 310 && h >= w * 1.3;
  const size = Math.max(
    10,
    Math.min(w / (beside ? 32 : 15.4), h / (below ? 24 : 16.3)),
  );
  return { beside, below, size };
}

interface Props {
  trim: boolean;
}

/** One month, with the dates of the page's To-do and Countdown cards. */
export function Calendar({ trim }: Props) {
  const now = useNow(false);
  const today = toDay(now);
  const { cards } = useDoc().doc;
  const { ref, size: box } = useSize();
  /** Months away from the current one. */
  const [offset, setOffset] = useState(0);
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const days = monthDays(first.getFullYear(), first.getMonth());
  const weeks = days.length / 7;
  const items = calendarItems(cards);
  const next = items.filter((i) => i.day >= today || isLate(i, today));
  const { beside, below, size } = layoutOf(box?.w ?? 0, box?.h ?? 0);
  return (
    <div
      ref={ref}
      class={clsx(
        "flex size-full leading-[calc(1.45*var(--lh))]",
        beside
          ? "gap-[var(--gx,1.6em)]"
          : "flex-col [justify-content:safe_var(--ay)]",
      )}
      style={{
        fontSize: `calc(${size}px * var(--ts))`,
      }}
    >
      <div
        class={clsx(
          "flex min-h-0 flex-col",
          beside
            ? "w-[15.4em] flex-none [justify-content:safe_var(--ay)]"
            : below
              ? "flex-none"
              : "flex-[0_1_auto]",
        )}
      >
        <div
          class={clsx(
            "flex flex-none items-center",
            // Only as tall as the name of the month: the buttons reach over both sides.
            trim ? "*:[button]:-my-[1em]" : "*:[button]:-my-[0.2em]",
          )}
        >
          <div
            class={clsx("min-w-0 flex-1 font-semibold", ONE_LINE, trim && TRIM)}
            aria-live="polite"
          >
            {(box && box.w < 140 ? shortMonthFormat : monthFormat).format(
              first,
            )}
          </div>
          <CardIconButton
            icon="left"
            label="Previous month"
            class={MONTH_BUTTON}
            onClick={() => setOffset(offset - 1)}
          />
          <CardIconButton
            icon="right"
            label="Next month"
            class={MONTH_BUTTON}
            onClick={() => setOffset(offset + 1)}
          />
        </div>
        {/* Rows 2.5em apart, closer when the card is too short for that. */}
        <table
          class="mt-[var(--gy,0.75em)] grid h-[calc(1.5em+var(--weeks)*2.54em)] min-h-0 grid-cols-7 grid-rows-[repeat(var(--weeks),minmax(0,1fr))] has-[thead.contents]:grid-rows-[auto_repeat(var(--weeks),minmax(0,1fr))] gap-[0.25em] text-center font-normal tabular-nums"
          style={{ "--weeks": weeks }}
        >
          {/* The smallest cards only have room for the numbers. */}
          <thead class={box && box.h < 110 ? "hidden" : "contents"}>
            <tr class="contents">
              {WEEKDAYS.map((name) => (
                <th
                  key={name}
                  class={clsx(
                    "p-0 pb-[0.6em] text-[max(9px,0.75em)] leading-[1.25] font-normal",
                    SECONDARY,
                    trim && TRIM_START,
                  )}
                >
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody class="contents">
            {Array.from({ length: weeks }, (_, week) => (
              <tr key={week} class="contents">
                {days.slice(week * 7, week * 7 + 7).map((day) => (
                  <Day
                    key={day}
                    day={day}
                    today={today}
                    outside={toDate(day).getMonth() !== first.getMonth()}
                    // Six weeks in a small card leave little room above the number.
                    tight={weeks > 5}
                    // Nor is there any for icons in the shortest cards.
                    icons={!box || box.h >= size * 15}
                    items={items.filter((item) => item.day === day)}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {below && (
        <Separator class="mt-[0.75em] mb-[0.65em] bg-current/(--soft)" />
      )}
      {(beside || below) &&
        (next.length ? (
          <div class="flex min-h-0 min-w-0 flex-1 flex-col">
            {beside && (
              <div
                class={clsx(
                  "mb-[var(--gy,0.65em)] flex-none font-semibold",
                  trim && TRIM,
                )}
              >
                Coming up
              </div>
            )}
            <ScrollList class="flex min-h-0 flex-col gap-[0.45em]">
              {next.map((item) => (
                <Item key={item.cardId + item.id} item={item} today={today} />
              ))}
            </ScrollList>
          </div>
        ) : (
          <div class={clsx("min-w-0", EMPTY_LIST)}>
            <Message
              icon="calendar"
              title="Nothing coming up"
              text="Dates from To-do and Countdown show here"
            />
          </div>
        ))}
    </div>
  );
}

const MONTH_BUTTON =
  "grid size-[1.7em] min-h-5 min-w-5 flex-none cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 opacity-70 hover:bg-current/(--soft) hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-current active:bg-current/(--hover) [&>svg]:size-[1.1em]";

interface DayProps {
  day: string;
  today: string;
  /** In the month before or after. */
  outside: boolean;
  tight: boolean;
  icons: boolean;
  items: CalendarItem[];
}

/** A box with the number of the day and an icon for each item. Pressing a day that has some lists them. */
function Day({ day, today, outside, tight, icons, items }: DayProps) {
  const isToday = day === today;
  const late = items.some((i) => isLate(i, today));
  const filled = isToday && !outside;
  const number = toDate(day).getDate();
  const name = dayFormat.format(toDate(day));
  const inside = clsx(
    "flex size-full flex-col items-center rounded-[0.5em]",
    icons ? (tight ? "pt-[0.14em]" : "pt-[0.28em]") : "justify-center",
  );
  return (
    <td
      class={clsx(
        "min-h-0 rounded-[0.5em] p-0 leading-none",
        isToday && "font-bold",
        filled
          ? "bg-(--card-accent) text-(--page-text)"
          : outside
            ? SECONDARY
            : late
              ? "bg-(--alert)/(--soft)"
              : items.length
                ? "bg-(--card-accent)/(--soft)"
                : clsx("bg-current/(--faint)", day < today && SECONDARY),
      )}
      aria-current={isToday ? "date" : undefined}
    >
      {items.length ? (
        <Popover
          label={`${name}: ${items.map((i) => i.title).join(", ")}`}
          trigger={
            <>
              <Num>{number}</Num>
              {icons && (
                <span
                  class={clsx(
                    "flex h-[0.75em] items-center gap-[0.15em]",
                    !filled &&
                      (late ? ALERT : outside ? SECONDARY : "card-accent"),
                  )}
                >
                  {items.slice(0, items.length > 2 ? 1 : 2).map((i) => (
                    <Mark key={i.cardId + i.id} type={i.type} />
                  ))}
                  {items.length > 2 && (
                    <small class="text-[max(8px,0.65em)] font-bold">
                      +{items.length - 1}
                    </small>
                  )}
                </span>
              )}
            </>
          }
          triggerClass={clsx(
            inside,
            "cursor-pointer border-0 bg-transparent p-0 leading-none text-inherit [font:inherit] hover:bg-current/(--soft) active:bg-current/(--hover) focus-visible:outline-2 focus-visible:outline-current",
          )}
          class={clsx("w-60 p-3", PAGE_COLORS)}
        >
          {() => (
            <>
              <div class="mb-2 font-semibold">{name}</div>
              <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
                {items.map((item) => (
                  <Item
                    key={item.cardId + item.id}
                    item={item}
                    today={today}
                    dated
                  />
                ))}
              </ul>
            </>
          )}
        </Popover>
      ) : (
        <div class={inside}>
          <Num>{number}</Num>
        </div>
      )}
    </td>
  );
}

const Num = ({ children }: { children: number }) => (
  <span class="text-[0.86em] leading-[1.17]">{children}</span>
);

/** A box to tick for a task, an hourglass for a countdown. */
const Mark = ({ type }: Pick<CalendarItem, "type">) =>
  type === "todo" ? (
    <span class="block size-[0.6em] rounded-[0.18em] border-[max(1px,0.1em)] border-solid border-current" />
  ) : (
    <span class="[&>svg]:size-[0.75em] [&>svg]:[stroke-width:2.25]">
      <Icon name="hourglass" />
    </span>
  );

interface ItemProps {
  item: CalendarItem;
  today: string;
  /** The day is already written above: only says how late it is. */
  dated?: boolean;
}

/** One line of a list. Tasks can be ticked off, which takes them off the calendar. */
function Item({ item, today, dated }: ItemProps) {
  const { type, id, cardId, title, day } = item;
  const late = isLate(item, today);
  const tile = clsx(
    "grid size-[1.6em] flex-none place-items-center rounded-[0.5em] border-0 p-0",
    late
      ? `${ALERT} bg-(--alert)/(--soft)`
      : "card-accent bg-(--card-accent)/(--soft)",
  );
  return (
    <li class="flex flex-none items-center gap-[0.6em] text-[0.93em]">
      {type === "todo" ? (
        <button
          type="button"
          class={clsx(
            tile,
            late
              ? "hover:bg-(--alert)/(--hover) active:bg-(--alert)/(--press)"
              : "hover:bg-(--card-accent)/(--hover) active:bg-(--card-accent)/(--press)",
            "group cursor-pointer [font-size:inherit] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current",
          )}
          title="Mark as done"
          aria-label={`Mark as done: ${title}`}
          onClick={() =>
            writeData("todo", cardId, (data) => ({
              tasks: data.tasks.map((t) =>
                t.id === id ? { ...t, done: true } : t,
              ),
            }))
          }
        >
          <span class="grid size-[0.85em] place-items-center rounded-[0.25em] border-[1.5px] border-solid border-current [&>svg]:size-[0.7em] [&>svg]:stroke-3 [&>svg]:opacity-0 group-hover:[&>svg]:opacity-100">
            <Icon name="check" />
          </span>
        </button>
      ) : (
        <span class={clsx(tile, "[&>svg]:size-[0.95em]")}>
          <Icon name="hourglass" />
        </span>
      )}
      <span class={clsx("min-w-0 flex-1", ONE_LINE)} title={title}>
        {title}
      </span>
      {(late || !dated) && (
        <small
          class={clsx(
            "flex-none text-[max(10px,0.85em)]",
            late ? ALERT : SECONDARY,
          )}
        >
          {late ? lateLabel(day, today) : dueLabel(day, today)}
        </small>
      )}
    </li>
  );
}
