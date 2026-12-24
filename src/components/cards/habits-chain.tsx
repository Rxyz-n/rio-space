import { Icon } from "@/components/ui/icon";
import { WEEKDAYS } from "@/model/calendar";
import { lastDays, runs, weekday } from "@/model/habits";
import { clamp, clsx } from "@/utils";
import type { LookProps } from "./habits-parts";
import { dayName, HabitName, moveFocus, Streak } from "./habits-parts";
import { ScrollList } from "./list-parts";
import { SECONDARY } from "./styles";

/** Width of a day in px, at least, and of the names beside the days in short cards. */
const DAY = 29;
const NAMES = 157;

/** The last days of each habit, by the first letter of their name. The done ones that follow each other are joined; today is the one that stands out. */
export function HabitsChain({
  habits,
  today,
  size,
  scale,
  actions,
}: LookProps) {
  /** Short and wide cards have the names beside the days. */
  const beside = size.h < 150 && size.w >= 330 * scale;
  const room = size.w - (beside ? NAMES * scale : 0);
  const days = lastDays(today, clamp(Math.floor(room / (DAY * scale)), 1, 31));
  const columns = {
    gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
  };
  const row = beside
    ? "flex flex-none items-center gap-[0.8em]"
    : "flex flex-none flex-col gap-[0.35em]";
  return (
    <ScrollList
      class={clsx(
        "flex min-h-0 flex-col [--in:4px]",
        beside ? "gap-[var(--gy,0.4em)]" : "gap-[var(--gy,0.7em)]",
      )}
    >
      {habits.map((habit) => (
        <li
          key={habit.id}
          class={clsx(
            "group",
            row,
            // Further from the title than from each other, unless the card has a gap of its own.
            "[@container(height>=150px)]:first:pt-[calc(var(--gy,1em)-var(--gy,0.7em))]",
          )}
        >
          <div
            class={clsx(
              "flex min-w-0 items-center gap-[0.3em]",
              beside && "w-[9.65em] flex-none",
            )}
          >
            <HabitName habit={habit} actions={actions} />
            <Streak habit={habit} today={today} />
          </div>
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would need its own look undone */}
          <div
            class="relative grid h-[max(24px,1.6em)] w-full min-w-0"
            style={columns}
            role="group"
            aria-label={habit.title}
            onKeyDown={(e) => moveFocus(e, { ArrowLeft: -1, ArrowRight: 1 })}
          >
            {runs(days, habit.days).map(({ start, length }) => (
              <span
                key={start}
                class="absolute inset-y-0 rounded-full bg-(--card-accent)/(--hover)"
                style={{
                  left: `${(start / days.length) * 100}%`,
                  width: `${(length / days.length) * 100}%`,
                }}
              />
            ))}
            {days.map((day) => {
              const done = habit.days.includes(day);
              const now = day === today;
              return (
                <button
                  key={day}
                  type="button"
                  class={clsx(
                    "relative grid cursor-pointer place-items-center rounded-full border-0 p-0 text-[max(10px,0.8em)] leading-none focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[1em] [&>svg]:stroke-3",
                    now && done
                      ? "bg-(--card-accent) text-(--page-text) hover:opacity-85 active:opacity-70"
                      : "bg-transparent hover:bg-(--card-accent)/(--hover) active:bg-(--card-accent)/(--press)",
                    now &&
                      !done &&
                      "card-accent mx-0.5 border-2 border-dashed border-(--card-accent)",
                    !now && (done ? "font-semibold text-inherit" : SECONDARY),
                  )}
                  title={dayName(day)}
                  aria-label={`${habit.title}, ${dayName(day)}`}
                  aria-pressed={done}
                  onClick={() => actions.onToggle(habit, day)}
                >
                  {now && done ? (
                    <Icon name="check" />
                  ) : (
                    WEEKDAYS[weekday(day)][0]
                  )}
                </button>
              );
            })}
          </div>
        </li>
      ))}
    </ScrollList>
  );
}
