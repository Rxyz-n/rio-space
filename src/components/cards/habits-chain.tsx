import { Icon } from "@/components/ui/icon";
import { WEEKDAYS } from "@/model/calendar";
import { lastDays, runs, weekday } from "@/model/habits";
import { clamp, clsx } from "@/utils";
import type { LookProps } from "./habits-parts";
import { dayName, HabitName, moveFocus, Streak } from "./habits-parts";
import { ScrollList } from "./list-parts";
import { SECONDARY, TRIMMED } from "./styles";

/** Width of a day in px, at least, and of the names beside the days in short cards. */
const DAY = 29;
const NAMES = 157;

/** The last days of each habit. The done ones that follow each other are joined. */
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
  const names = beside
    ? "w-[9.65em] flex-none"
    : // The heading only needs its days.
      "";
  return (
    <>
      <div
        class={clsx(
          row,
          // As wide as the list, which keeps room for its scrollbar when the card has no padding.
          "mr-[max(0px,10px-var(--pr))] [@container(height<80px)]:hidden",
          // Further from the title than the habits are from each other, unless the card has a gap of its own.
          "[@container(height>=150px)]:mt-[calc(var(--gy,1.2em)-var(--gy,0.7em))]",
        )}
        aria-hidden="true"
      >
        {beside && <span class={names} />}
        <div
          class="grid w-full min-w-0 text-center text-[max(10px,0.73em)] leading-[1.2]"
          style={columns}
        >
          {days.map((day) => (
            <span
              key={day}
              class={clsx(
                TRIMMED,
                day === today ? "card-accent font-bold" : SECONDARY,
              )}
            >
              {WEEKDAYS[weekday(day)][0]}
            </span>
          ))}
        </div>
      </div>
      <ScrollList
        class={clsx(
          "flex min-h-0 flex-col [--in:4px]",
          beside ? "gap-[var(--gy,0.4em)]" : "gap-[var(--gy,0.45em)]",
        )}
      >
        {habits.map((habit) => (
          <li key={habit.id} class={clsx("group", row)}>
            <div class={clsx("flex min-w-0 items-center gap-[0.3em]", names)}>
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
                  class="absolute inset-y-0 rounded-full bg-(--card-accent)"
                  style={{
                    left: `${(start / days.length) * 100}%`,
                    width: `${(length / days.length) * 100}%`,
                  }}
                />
              ))}
              {days.map((day) => {
                const done = habit.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    class={clsx(
                      "relative grid cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[0.8em] [&>svg]:stroke-3",
                      done
                        ? "text-(--page-text) hover:bg-(--page-text)/(--soft) active:bg-(--page-text)/(--hover)"
                        : "text-inherit hover:bg-(--card-accent)/(--hover) active:bg-(--card-accent)/(--press)",
                      !done &&
                        day === today &&
                        "mx-0.5 border-2 border-dashed border-(--card-accent)",
                    )}
                    title={dayName(day)}
                    aria-label={`${habit.title}, ${dayName(day)}`}
                    aria-pressed={done}
                    onClick={() => actions.onToggle(habit, day)}
                  >
                    {done ? (
                      <Icon name="check" />
                    ) : (
                      day !== today && (
                        <span class="size-[0.4em] rounded-full bg-current/(--hover)" />
                      )
                    )}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ScrollList>
    </>
  );
}
