import { useEffect, useRef } from "preact/hooks";

import { ONE_LINE, SECONDARY, TRIM } from "@/components/shared/styles";
import { useSize } from "@/hooks/use-size";
import type { Habit } from "@/model/types";
import { clsx } from "@/utils";
import type { LookProps } from "./habits-parts";
import { dayName, HabitName, moveFocus } from "./habits-parts";
import { lastDays, streak, weekday, weekGrid } from "./model";

/** Between the squares, and the largest side of one, in px. */
const GAP = 3;
const MAX_SQUARE = 20;

/** One habit: its days in a row, large, beside its weeks. The others are picked by name. */
export function HabitsGrid({ habits, current, today, actions }: LookProps) {
  const count = streak(current, today);
  const { ref, size: box } = useSize();
  const { weeks, size } = weekGrid(box?.w ?? 0, box?.h ?? 0, GAP, MAX_SQUARE);
  const names = useRef<HTMLDivElement>(null);
  // The name of the one shown, and a bit of those beside it.
  useEffect(() => {
    const list = names.current!;
    const chosen = list.querySelector<HTMLElement>("[data-current]")!;
    list.scrollLeft =
      chosen.offsetLeft - (list.clientWidth - chosen.offsetWidth) / 2;
  }, [current.id]);
  return (
    <>
      <div class="flex min-h-0 flex-1 [align-items:var(--ay)] gap-[var(--gx,0.9em)]">
        {/* As tall as the squares, to be in the middle of them. The narrowest cards only have room for the squares. */}
        <div
          class="flex max-w-[45%] flex-none flex-col justify-center gap-[0.65em] @max-[180px]:hidden"
          style={{ height: weeks ? `${7 * (size + GAP) - GAP}px` : undefined }}
        >
          <div
            class={clsx(
              "text-[2.8em] leading-none font-bold tabular-nums @min-[330px]:text-[3.6em]",
              TRIM,
            )}
          >
            {count}
          </div>
          <div class={clsx("text-[0.87em]", SECONDARY, TRIM)}>
            {count === 1 ? "day" : "days"}
            <span class="@max-[330px]:hidden"> in a row</span>
          </div>
          <div
            class={clsx(
              "font-semibold [@container(height>=150px)]:hidden",
              ONE_LINE,
              TRIM,
            )}
            title={current.title}
          >
            {current.title}
          </div>
        </div>
        <div ref={ref} class="relative min-w-0 flex-1 self-stretch">
          {weeks > 0 && (
            <Weeks
              habit={current}
              today={today}
              weeks={weeks}
              size={size}
              onToggle={(day) => actions.onToggle(current, day)}
            />
          )}
        </div>
      </div>
      <div
        ref={names}
        class="relative flex flex-none gap-[1.1em] overflow-x-auto text-[0.87em] font-semibold [scrollbar-width:none] [@container(height<150px)]:hidden"
      >
        {habits.map((habit) => {
          const tab = "flex h-[max(24px,2em)] flex-none items-center";
          return habit === current ? (
            <span
              key={habit.id}
              data-current
              class={clsx(
                tab,
                "group relative max-w-full gap-[0.3em] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-(--card-accent)",
              )}
            >
              <HabitName habit={habit} actions={actions} />
            </span>
          ) : (
            <button
              key={habit.id}
              type="button"
              class={clsx(
                tab,
                SECONDARY,
                "cursor-pointer rounded-sm border-0 bg-transparent p-0 hover:text-inherit active:opacity-70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current",
              )}
              onClick={() => actions.onPick(habit)}
            >
              {habit.title}
            </button>
          );
        })}
      </div>
    </>
  );
}

interface WeeksProps {
  habit: Habit;
  today: string;
  weeks: number;
  /** Side of a square, in px. */
  size: number;
  onToggle: (day: string) => void;
}

/** A column a week, Monday on top, as many as the width holds. The days left of this week are faint. */
function Weeks({ habit, today, weeks, size, onToggle }: WeeksProps) {
  const left = 6 - weekday(today);
  const done = new Set(habit.days);
  const square = "size-full rounded-[22%]";
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would need its own look undone
    <div
      class="absolute inset-0 grid grid-flow-col [align-content:var(--ay)]"
      style={{
        gap: `${GAP}px`,
        gridTemplateRows: `repeat(7, ${size}px)`,
        gridAutoColumns: `${size}px`,
      }}
      role="group"
      aria-label={habit.title}
      onKeyDown={(e) =>
        moveFocus(e, {
          ArrowUp: -1,
          ArrowDown: 1,
          ArrowLeft: -7,
          ArrowRight: 7,
        })
      }
    >
      {lastDays(today, weeks * 7 - left).map((day) => (
        <button
          key={day}
          type="button"
          // Tab goes to today, the arrow keys to the other days.
          tabIndex={day === today ? 0 : -1}
          class={clsx(
            square,
            "cursor-pointer border-solid border-current p-0 hover:opacity-85 active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current",
            day === today ? "border-2" : "border-0",
            done.has(day) ? "bg-(--card-accent)" : "bg-current/(--soft)",
          )}
          title={dayName(day)}
          aria-label={`${habit.title}, ${dayName(day)}`}
          aria-pressed={done.has(day)}
          onClick={() => onToggle(day)}
        />
      ))}
      {Array.from({ length: left }, (_, i) => (
        <span key={i} class={clsx(square, "bg-current/(--faint)")} />
      ))}
    </div>
  );
}
