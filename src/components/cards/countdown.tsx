import { useNow } from "@/hooks/use-now";
import { LED_FONT } from "@/model/constants";
import type { Upcoming } from "@/model/countdown";
import { timeLeft, unitOf, upcoming } from "@/model/countdown";
import { toDate, toDay } from "@/model/todo";
import type { CardOf, Style } from "@/model/types";
import { clsx, two } from "@/utils";
import { ScrollList } from "./list-parts";
import {
  LED_TRIM,
  ONE_LINE,
  SECONDARY,
  TRIM,
  TRIM_END,
  TRIM_START,
} from "./styles";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateText = (day: string) => dateFormat.format(toDate(day));

interface Props {
  card: CardOf<"countdown">;
}

export function Countdown({ card }: Props) {
  const { data } = card;
  const { gapY, text } = card.style;
  const now = useNow(data.look === "timer");
  const events = upcoming(data.dates, toDay(now));
  if (!events.length)
    return (
      <div class="text-[length:calc(15px*var(--ts))] leading-[calc(1.3*var(--lh))]">
        No date
      </div>
    );
  if (data.look === "list")
    return <List events={events} text={text} gapY={gapY} />;
  const [next] = events;
  return (
    <div
      class={clsx(
        "flex size-full flex-col [align-items:var(--ax)] [justify-content:safe_var(--ay)]",
        // At both ends of the card until there is a gap.
        gapY === null && "*:first:mb-auto",
      )}
      style={{ gap: gapY === null ? undefined : `${gapY}px` }}
    >
      <Event event={next} text={text} />
      {data.look === "timer" && next.days > 0 ? (
        <Timer left={timeLeft(next.day, now)} text={text} />
      ) : (
        <Days days={next.days} text={text} />
      )}
    </div>
  );
}

interface TextProps {
  text: Style["text"];
}

interface EventProps extends TextProps {
  event: Upcoming;
}

/** The title above the date. Trimmed on the outside only: the room between them stays. The smallest cards only have room for the number. */
const Event = ({ event: { title, day }, text }: EventProps) => (
  <div class="max-w-full flex-none leading-[calc(1.35*var(--lh))] [@container(height<45px)]:hidden">
    {title && (
      <div
        class={clsx(
          "text-[length:calc(clamp(14px,min(8cqw,10.5cqh),34px)*var(--ts))]",
          ONE_LINE,
          text.trim &&
            clsx(
              TRIM_START,
              "[@container(height<110px)]:[text-box:trim-both_cap_alphabetic]",
            ),
        )}
        style={{ fontWeight: Math.max(600, text.weight) }}
        title={title}
      >
        {title}
      </div>
    )}
    <div
      class={clsx(
        "text-[length:calc(clamp(12px,min(5.5cqw,7.8cqh),24px)*var(--ts))] [@container(height<110px)]:hidden",
        SECONDARY,
        ONE_LINE,
        text.trim && (title ? TRIM_END : TRIM),
      )}
    >
      {dateText(day)}
    </div>
  </div>
);

interface DaysProps extends TextProps {
  days: number;
}

function Days({ days, text }: DaysProps) {
  const number = days ? two(Math.abs(days)) : "Today";
  const unit = days ? unitOf(days) : "";
  const led = text.font === LED_FONT;
  // Estimated widths in em, so the text always fits the card.
  const numberEm = days ? number.length * (led ? 0.82 : 0.64) : 2.9;
  return (
    <div
      class="flex flex-none items-baseline text-[length:calc(min(100cqw/var(--w),(100cqw-var(--unit))/var(--n),55cqh)*var(--ts))] leading-[calc(0.95*var(--lh))] whitespace-nowrap tabular-nums @max-[70px]:text-[length:calc(min(100cqw/var(--n),90cqh)*var(--ts))]"
      style={{
        "--n": numberEm,
        "--w": numberEm + unit.length * 0.13 + 0.1,
        // Room for the unit at its smallest size.
        "--unit": `${unit.length * 6 + 4}px`,
      }}
    >
      <div
        class={clsx(
          "card-accent medium-stroke",
          // Taller, for the tail of the "y".
          !days && "leading-[calc(1.2*var(--lh))]",
          text.trim && TRIM,
          text.trim && led && days !== 0 && LED_TRIM,
        )}
      >
        {number}
      </div>
      {unit && (
        <div
          class={clsx(
            "ml-[0.35em] text-[length:max(10px,0.22em)] @max-[70px]:hidden",
            SECONDARY,
            text.trim && TRIM,
          )}
        >
          {unit}
        </div>
      )}
    </div>
  );
}

const UNITS = ["days", "hours", "min", "sec"];

interface TimerProps extends TextProps {
  /** In the order of UNITS. */
  left: number[];
}

/** Narrow cards only show the days and hours, the smallest only the days. The gap leaves room for the numbers. */
function Timer({ left, text }: TimerProps) {
  const led = text.font === LED_FONT;
  return (
    <div
      class="grid w-full flex-none grid-cols-4 gap-[min(var(--gx,max(6px,2.8cqw)),12cqw)] text-center text-[length:calc(min(12cqw/var(--fit),19cqh)*var(--ts))] @max-[200px]:grid-cols-2 @max-[200px]:text-[length:calc(min(25cqw/var(--fit),28cqh)*var(--ts))] @max-[70px]:grid-cols-1 @max-[70px]:text-[length:calc(min(50cqw/var(--fit),60cqh)*var(--ts))]"
      // From 3 digits, the days need smaller text to fit their box.
      style={{
        "--fit": Math.max(1, String(left[0]).length / (led ? 2.2 : 2.75)),
      }}
    >
      {left.map((n, i) => (
        <div
          key={UNITS[i]}
          class={clsx(
            "min-w-0 rounded-[0.3em] bg-current/10 py-[0.2em]",
            i === 1 && "@max-[70px]:hidden",
            i > 1 && "@max-[200px]:hidden",
          )}
        >
          <div
            class={clsx(
              "card-accent leading-[calc(1.15*var(--lh))] tabular-nums medium-stroke",
              text.trim &&
                clsx(
                  TRIM_START,
                  led && LED_TRIM,
                  "[@container(height<45px)]:[text-box:trim-both_cap_alphabetic]",
                ),
            )}
          >
            {two(n)}
          </div>
          <div
            class={clsx(
              "text-[length:max(10px,0.37em)] leading-[calc(1.35*var(--lh))] [@container(height<45px)]:hidden",
              SECONDARY,
              text.trim && TRIM_END,
            )}
          >
            {i === 0 && n === 1 ? "day" : UNITS[i]}
          </div>
        </div>
      ))}
    </div>
  );
}

interface ListProps extends TextProps {
  events: Upcoming[];
  gapY: number | null;
}

/** Every date. The numbers share a column as wide as the widest one. */
function List({ events, text: { trim, font }, gapY }: ListProps) {
  const ledTrim = trim && font === LED_FONT && LED_TRIM;
  return (
    <ScrollList
      class="grid h-[calc(100%+8px)] self-start grid-cols-[auto_1fr_auto] [align-content:safe_var(--ay)] gap-x-[var(--gx,0.7em)] [--in:4px] gap-y-[var(--gap,0.4em)] text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))] @max-[180px]:grid-cols-[auto_1fr] @max-[180px]:gap-x-[var(--gx,0.5em)] @max-[180px]:text-[length:calc(13px*var(--ts))] @max-[70px]:gap-x-0 @max-[70px]:text-[length:calc(11px*var(--ts))]"
      // Half above the line between two dates, half below.
      style={{ "--gap": gapY === null ? undefined : `${gapY / 2}px` }}
    >
      {events.map(({ id, title, day, days }) => (
        <li
          key={id}
          class={clsx(
            "col-span-full grid grid-cols-subgrid items-center border-0 border-solid not-first:border-t not-first:pt-[var(--gap,0.4em)] not-first:@max-[70px]:border-t-0",
            // The line above a dimmed date looks the same as the others.
            days < 0 ? "border-current/40 opacity-50" : "border-current/20",
          )}
        >
          <div
            class={clsx(
              "card-accent text-start text-[1.9em] leading-[calc(1.2*var(--lh))] tabular-nums medium-stroke @max-[180px]:text-[1.5em]",
              trim && TRIM,
              ledTrim,
            )}
          >
            {two(Math.abs(days))}
          </div>
          <div class="min-w-0 text-start">
            {title && (
              <div
                class={clsx(
                  ONE_LINE,
                  trim &&
                    clsx(
                      TRIM_START,
                      "@max-[180px]:[text-box:trim-both_cap_alphabetic]",
                    ),
                  ledTrim,
                )}
                title={title}
              >
                {title}
              </div>
            )}
            <div
              class={clsx(
                "text-[0.83em] @max-[180px]:hidden",
                SECONDARY,
                ONE_LINE,
                trim && (title ? TRIM_END : TRIM),
                !title && ledTrim,
              )}
            >
              {dateText(day)}
            </div>
          </div>
          <div
            class={clsx(
              "text-end text-[0.83em] @max-[180px]:hidden",
              days ? SECONDARY : "card-accent",
              trim && TRIM,
              ledTrim,
            )}
          >
            {days ? unitOf(days) : "Today"}
          </div>
        </li>
      ))}
    </ScrollList>
  );
}
