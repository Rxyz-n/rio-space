import { useState } from "preact/hooks";

import type { IconName } from "@/components/ui/icon";
import { Icon } from "@/components/ui/icon";
import { Separator } from "@/components/ui/separator";
import { useNow } from "@/hooks/use-now";
import { clsx } from "@/utils";
import { SECONDARY, TRIM, TRIM_START } from "./styles";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});

/** Rows of 7 days, Monday first. 0: a cell outside the month. */
function weeksOf(first: Date) {
  const blanks = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return Array.from({ length: Math.ceil((blanks + days) / 7) }, (_, week) =>
    WEEKDAYS.map((_, i) => {
      const day = week * 7 + i - blanks + 1;
      return day >= 1 && day <= days ? day : 0;
    }),
  );
}

interface Props {
  trim: boolean;
}

/** One month. */
export function Calendar({ trim }: Props) {
  const now = useNow(false);
  /** Months away from the current one. */
  const [offset, setOffset] = useState(0);
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const weeks = weeksOf(first);
  return (
    <div class="flex size-full flex-col [justify-content:safe_var(--ay)] text-[length:calc(max(10px,min(100cqw/17,100cqh/16))*var(--ts))] leading-[calc(1.5*var(--lh))]">
      <div
        class={clsx(
          "flex flex-none items-center",
          // Only as tall as the name of the month: the buttons reach over both sides.
          trim && "*:[button]:-my-[1em]",
        )}
      >
        <div
          class={clsx("min-w-0 flex-1 font-semibold", trim && TRIM)}
          aria-live="polite"
        >
          {monthFormat.format(first)}
        </div>
        <MonthButton
          icon="left"
          label="Previous month"
          onClick={() => setOffset(offset - 1)}
        />
        <MonthButton
          icon="right"
          label="Next month"
          onClick={() => setOffset(offset + 1)}
        />
      </div>
      {/* In the text color, to suit any card. In the middle of the gap. */}
      <Separator class="mt-[calc(var(--gy,1em)/2)] mb-[calc(var(--gy,1.2em)/2)] bg-current/20" />
      {/* Rows 2.2em apart, closer when the card is too short for that. */}
      <table
        class="h-[calc(1.7em+var(--weeks)*2.2em)] min-h-0 w-full table-fixed border-collapse text-center font-normal tabular-nums"
        style={{ "--weeks": weeks.length }}
      >
        <thead>
          <tr>
            {WEEKDAYS.map((name) => (
              <th
                key={name}
                class={clsx(
                  "p-0 pb-[0.4em] text-[max(10px,0.85em)] font-normal",
                  SECONDARY,
                  trim && TRIM_START,
                )}
              >
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, i) => (
            <tr key={i}>
              {week.map((day, j) => {
                const today = !offset && day === now.getDate();
                const past = !offset && day < now.getDate();
                return (
                  <td
                    key={j}
                    class={clsx(
                      "p-0 pt-2",
                      today && "card-accent font-bold",
                      past && SECONDARY,
                    )}
                    aria-current={today ? "date" : undefined}
                  >
                    {day || null}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface MonthButtonProps {
  icon: IconName;
  label: string;
  onClick: () => void;
}

const MonthButton = ({ icon, label, onClick }: MonthButtonProps) => (
  <button
    type="button"
    class="grid size-[1.7em] min-h-5 min-w-5 flex-none cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 opacity-70 focus-ring hover:bg-current/15 hover:opacity-100 focus-visible:opacity-100 active:bg-current/25 [&>svg]:size-[1.1em]"
    aria-label={label}
    title={label}
    onClick={onClick}
  >
    <Icon name={icon} />
  </button>
);
