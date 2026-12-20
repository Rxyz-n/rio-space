import { useNow } from "@/hooks/use-now";
import type { Upcoming } from "@/model/countdown";
import { timeLeft, unitOf, upcoming } from "@/model/countdown";
import { toDate, toDay } from "@/model/todo";
import type { CardData } from "@/model/types";
import { clsx } from "@/utils";
import { ScrollList } from "./list-parts";

/** Days from which a date in the list stands out. */
const SOON = 7;
/** The card's accent color; until one is chosen, yellow mixed with the text color, to stay readable on light and dark cards. */
const YELLOW =
  "text-[color:var(--card-accent,color-mix(in_oklab,#e3bf3c_var(--tint),currentcolor))]";

const two = (n: number) => String(n).padStart(2, "0");
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateText = (day: string) => dateFormat.format(toDate(day));

interface Props {
  data: CardData["countdown"];
}

export function Countdown({ data }: Props) {
  const now = useNow(data.look === "timer");
  const events = upcoming(data.dates, toDay(now));
  if (!events.length)
    return (
      <div class="text-[length:calc(15px*var(--ts))] leading-[calc(1.3*var(--lh))]">
        No date
      </div>
    );
  if (data.look === "list") return <List events={events} />;
  const [next] = events;
  return (
    <div class="flex size-full flex-col justify-between [@container(height<45px)]:justify-center">
      {/* The smallest cards only have room for the number. */}
      <div class="flex-none leading-[calc(1.35*var(--lh))] [@container(height<45px)]:hidden">
        {next.title && (
          <div
            class="truncate text-[length:calc(clamp(14px,min(8cqw,10.5cqh),34px)*var(--ts))] font-semibold"
            title={next.title}
          >
            {next.title}
          </div>
        )}
        <div class="truncate text-[length:calc(clamp(12px,min(5.5cqw,7.8cqh),24px)*var(--ts))] opacity-70 [@container(height<110px)]:hidden">
          {dateText(next.day)}
        </div>
      </div>
      {data.look === "timer" && next.days > 0 ? (
        <Timer parts={timeLeft(next.day, now)} />
      ) : (
        <Days days={next.days} />
      )}
    </div>
  );
}

function Days({ days }: { days: number }) {
  const number = days ? two(Math.abs(days)) : "Today";
  const unit = days ? unitOf(days) : "";
  // Estimated widths in em, so the text always fits the card.
  const numberEm = days ? number.length * 0.64 : 2.9;
  return (
    <div
      class={clsx(
        "text-[length:calc(min(100cqw/var(--w),(100cqw-var(--unit))/var(--n),55cqh)*var(--ts))] whitespace-nowrap tabular-nums @max-[70px]:text-[length:calc(min(100cqw/var(--n),90cqh)*var(--ts))]",
        days
          ? "leading-[calc(0.95*var(--lh))]"
          : // Taller, for the tail of the "y".
            `leading-[calc(1.2*var(--lh))] ${YELLOW}`,
      )}
      style={{
        "--n": numberEm,
        "--w": numberEm + unit.length * 0.13 + 0.1,
        // Room for the unit at its smallest size.
        "--unit": `${unit.length * 6 + 4}px`,
      }}
    >
      <span class="card-accent medium-stroke">{number}</span>
      {unit && (
        <span class="ml-[0.35em] text-[max(10px,0.22em)] opacity-70 @max-[70px]:hidden">
          {unit}
        </span>
      )}
    </div>
  );
}

const UNITS = ["days", "hours", "min", "sec"];

/** Narrow cards only show the days and hours, the smallest only the days. */
const Timer = ({ parts }: { parts: number[] }) => (
  <div
    class="grid grid-cols-4 gap-[max(6px,2.8cqw)] text-center text-[length:calc(min(12cqw/var(--fit),19cqh)*var(--ts))] @max-[200px]:grid-cols-2 @max-[200px]:text-[length:calc(min(25cqw/var(--fit),28cqh)*var(--ts))] @max-[70px]:grid-cols-1 @max-[70px]:text-[length:calc(min(50cqw/var(--fit),60cqh)*var(--ts))]"
    // From 3 digits, the days need smaller text to fit their box.
    style={{ "--fit": Math.max(1, String(parts[0]).length / 2.75) }}
  >
    {parts.map((n, i) => (
      <div
        key={UNITS[i]}
        class={clsx(
          "min-w-0 rounded-[0.3em] bg-current/10 py-[0.2em]",
          i === 1 && "@max-[70px]:hidden",
          i > 1 && "@max-[200px]:hidden",
        )}
      >
        <div class="card-accent leading-[calc(1.15*var(--lh))] tabular-nums medium-stroke">
          {two(n)}
        </div>
        <div class="text-[max(10px,0.37em)] leading-[calc(1.35*var(--lh))] opacity-70 [@container(height<45px)]:hidden">
          {i === 0 && n === 1 ? "day" : UNITS[i]}
        </div>
      </div>
    ))}
  </div>
);

/** Every date. The numbers share a column as wide as the widest one. */
const List = ({ events }: { events: Upcoming[] }) => (
  <ScrollList class="grid h-full grid-cols-[auto_1fr_auto] content-start gap-x-[0.7em] gap-y-[0.4em] text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))] @max-[180px]:grid-cols-[auto_1fr] @max-[180px]:gap-x-[0.5em] @max-[180px]:text-[length:calc(13px*var(--ts))] @max-[70px]:gap-x-0 @max-[70px]:text-[length:calc(11px*var(--ts))]">
    {events.map(({ id, title, day, days }) => (
      <li
        key={id}
        class={clsx(
          "col-span-full grid grid-cols-subgrid items-center border-0 border-solid not-first:border-t not-first:pt-[0.4em] not-first:@max-[70px]:border-t-0",
          // The line above a dimmed date looks the same as the others.
          days < 0 ? "border-current/40 opacity-50" : "border-current/20",
        )}
      >
        <span
          class={clsx(
            "text-start text-[1.9em] @max-[180px]:text-[1.5em] leading-[calc(1.2*var(--lh))] tabular-nums medium-stroke",
            days >= 0 && days <= SOON ? YELLOW : "card-accent",
          )}
        >
          {two(Math.abs(days))}
        </span>
        <div class="min-w-0 text-start">
          {title && (
            <div class="truncate" title={title}>
              {title}
            </div>
          )}
          <div class="truncate text-[0.83em] opacity-70 @max-[180px]:hidden">
            {dateText(day)}
          </div>
        </div>
        <span
          class={clsx(
            "text-end text-[0.83em] @max-[180px]:hidden",
            days ? "opacity-70" : YELLOW,
          )}
        >
          {days ? unitOf(days) : "Today"}
        </span>
      </li>
    ))}
  </ScrollList>
);
