import type { ComponentProps } from "preact";

import { useNow } from "@/hooks/use-now";
import { LED_FONT } from "@/model/constants";
import type { Upcoming } from "@/model/countdown";
import { timeLeft, unitOf, upcoming } from "@/model/countdown";
import { cardLook, places } from "@/model/parts";
import { toDate, toDay } from "@/model/todo";
import type { CardOf, PartLook } from "@/model/types";
import { clsx, two } from "@/utils";
import { FLEX, partCss } from "@/utils/style";
import { ScrollList } from "./list-parts";
import { Part } from "./part";
import { ACCENT_OR_YELLOW } from "./styles";

/** Days from which a date in the list stands out. */
const SOON = 7;

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateText = (day: string) => dateFormat.format(toDate(day));

/** Cut short with "…" at the sides only, so that a trimmed line keeps its accents and tails. */
const ONE_LINE = "overflow-x-clip text-ellipsis whitespace-nowrap";

/** For a trimmed part in LED_FONT: its digits are 1em tall, more than the capitals that the box is cut to. */
const LED_TRIM =
  "supports-[text-box:trim-both_cap_alphabetic]:pt-[calc(1em-1cap)]";

interface Props {
  card: CardOf<"countdown">;
}

export function Countdown({ card }: Props) {
  const { data } = card;
  const { gapY } = card.style;
  const now = useNow(data.look === "timer");
  const events = upcoming(data.dates, toDay(now));
  if (!events.length)
    return (
      <div class="text-[length:calc(15px*var(--ts))] leading-[calc(1.3*var(--lh))]">
        No date
      </div>
    );
  if (data.look === "list") return <List card={card} events={events} />;
  const [next] = events;
  const at = places(card);
  const shown = data.parts
    .map((p, i) => ({
      ...p,
      look: { ...cardLook(card, p.id), ...p.own, valign: at[i] },
    }))
    .filter((p) => p.visible);

  // At both ends, the parts share a layer, so that they never cover each other.
  const spread =
    gapY === null && shown.map((p) => p.look.valign).join() === "start,end";
  // Otherwise one for each place, so that a part in the middle stays there whatever is above or below it.
  const layers = spread
    ? [{ justify: "space-between", stack: shown }]
    : (["start", "center", "end"] as const).map((valign) => ({
        justify: FLEX[valign],
        stack: shown.filter((p) => p.look.valign === valign),
      }));
  return layers.map(
    ({ justify, stack }) =>
      stack.length > 0 && (
        <div
          key={justify}
          class={clsx(
            "absolute inset-0 flex flex-col [align-items:var(--ax)] [justify-content:var(--at)]",
            gapY === null && !spread && "gap-[max(4px,4cqh)]",
            // Alone on the smallest cards, unless it was placed.
            gapY === null &&
              stack.every((p) => !p.own.valign) &&
              "[@container(height<45px)]:justify-center",
          )}
          style={{
            "--at": justify,
            gap: gapY === null ? undefined : `${gapY}px`,
          }}
        >
          {stack.map(({ id, own, look }) => {
            const shared = {
              key: id,
              id,
              opacity: look.opacity,
              trim: look.trim,
              style: partCss(own),
            };
            if (id === "event")
              return (
                <Part
                  {...shared}
                  class={clsx(
                    "max-w-full flex-none leading-[calc(1.35*var(--lh))]",
                    // The smallest cards only have room for the number.
                    shown.length > 1 && "[@container(height<45px)]:hidden",
                  )}
                >
                  {next.title && (
                    <div
                      class={clsx(
                        ONE_LINE,
                        "text-[length:calc(clamp(14px,min(8cqw,10.5cqh),34px)*var(--ts))]",
                      )}
                      style={{ fontWeight: look.weight }}
                      title={next.title}
                    >
                      {next.title}
                    </div>
                  )}
                  <div
                    class={clsx(
                      ONE_LINE,
                      "text-[length:calc(clamp(12px,min(5.5cqw,7.8cqh),24px)*var(--ts))] opacity-70 [@container(height<110px)]:hidden",
                    )}
                  >
                    {dateText(next.day)}
                  </div>
                </Part>
              );
            return data.look === "timer" && next.days > 0 ? (
              <Timer
                key={id}
                left={timeLeft(next.day, now)}
                look={look}
                part={shared}
              />
            ) : (
              <Days key={id} days={next.days} look={look} part={shared} />
            );
          })}
        </div>
      ),
  );
}

interface CountProps {
  look: PartLook;
  part: Omit<ComponentProps<typeof Part>, "class" | "children">;
}

interface DaysProps extends CountProps {
  days: number;
}

function Days({ days, look, part }: DaysProps) {
  const number = days ? two(Math.abs(days)) : "Today";
  const unit = days ? unitOf(days) : "";
  // Estimated widths in em, so the text always fits the card.
  const digitEm = look.font === LED_FONT ? 0.82 : 0.64;
  const numberEm = days ? number.length * digitEm : 2.9;
  return (
    <Part
      {...part}
      class={clsx(
        "flex-none text-[length:calc(min(100cqw/var(--w),(100cqw-var(--unit))/var(--n),55cqh)*var(--ts))] whitespace-nowrap tabular-nums @max-[70px]:text-[length:calc(min(100cqw/var(--n),90cqh)*var(--ts))]",
        days
          ? clsx(
              "leading-[calc(0.95*var(--lh))]",
              look.trim && look.font === LED_FONT && LED_TRIM,
            )
          : // Taller, for the tail of the "y".
            clsx("leading-[calc(1.2*var(--lh))]", ACCENT_OR_YELLOW),
      )}
      style={{
        ...part.style,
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
    </Part>
  );
}

const UNITS = ["days", "hours", "min", "sec"];

interface TimerProps extends CountProps {
  /** In the order of UNITS. */
  left: number[];
}

/** Narrow cards only show the days and hours, the smallest only the days. */
const Timer = ({ left, look, part }: TimerProps) => (
  <Part
    {...part}
    // Only for the text in the boxes: see below.
    trim={false}
    class="w-full flex-none text-[length:calc(min(12cqw/var(--fit),19cqh)*var(--ts))] @max-[200px]:text-[length:calc(min(25cqw/var(--fit),28cqh)*var(--ts))] @max-[70px]:text-[length:calc(min(50cqw/var(--fit),60cqh)*var(--ts))]"
    style={{
      ...part.style,
      // From 3 digits, the days need smaller text to fit their box.
      "--fit": Math.max(
        1,
        String(left[0]).length / (look.font === LED_FONT ? 2.2 : 2.75),
      ),
    }}
  >
    <div class="grid grid-cols-4 gap-[max(6px,2.8cqw)] text-center @max-[200px]:grid-cols-2 @max-[70px]:grid-cols-1">
      {left.map((n, i) => (
        <div
          key={UNITS[i]}
          class={clsx(
            "min-w-0 rounded-[0.3em] bg-current/10 py-[0.2em]",
            look.trim && "[text-box:trim-both_cap_alphabetic]",
            look.trim &&
              look.font === LED_FONT &&
              "supports-[text-box:trim-both_cap_alphabetic]:pt-[calc(1.2em-1cap)]",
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
  </Part>
);

interface ListProps {
  card: CardOf<"countdown">;
  events: Upcoming[];
}

/** Every date. The numbers share a column as wide as the widest one. */
function List({ card, events }: ListProps) {
  const { gapY } = card.style;
  const [event, count] = (["event", "count"] as const).map((id) => {
    const { visible, own } = card.data.parts.find((p) => p.id === id)!;
    const look = { ...cardLook(card, id), ...own };
    return {
      visible,
      led: look.trim && look.font === LED_FONT && LED_TRIM,
      part: {
        id,
        opacity: look.opacity,
        trim: look.trim,
        style: partCss(own),
      },
    };
  });
  if (!event.visible && !count.visible) return null;
  return (
    <ScrollList
      class={clsx(
        "grid h-[calc(100%+8px)] self-start content-start gap-x-[0.7em] gap-y-[var(--gap,0.4em)] text-[length:calc(var(--base)*var(--ts))] [--base:15px] [--in:4px] @max-[180px]:gap-x-[0.5em] @max-[180px]:[--base:13px] @max-[70px]:gap-x-0 @max-[70px]:[--base:11px]",
        !count.visible
          ? "grid-cols-1"
          : event.visible
            ? "grid-cols-[auto_1fr_auto] @max-[180px]:grid-cols-[auto_1fr]"
            : "grid-cols-[auto_1fr]",
      )}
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
          {count.visible && (
            <Part
              {...count.part}
              class={clsx(
                "text-start text-[length:calc(1.9*var(--base)*var(--ts))] leading-[calc(1.2*var(--lh))] tabular-nums medium-stroke @max-[180px]:text-[length:calc(1.5*var(--base)*var(--ts))]",
                count.led,
              )}
            >
              <span
                class={
                  days >= 0 && days <= SOON ? ACCENT_OR_YELLOW : "card-accent"
                }
              >
                {two(Math.abs(days))}
              </span>
            </Part>
          )}
          {event.visible && (
            <Part
              {...event.part}
              class={clsx(
                "min-w-0 text-start text-[length:calc(var(--base)*var(--ts))] leading-[calc(1.35*var(--lh))]",
                event.led,
              )}
            >
              {title && (
                <div class={ONE_LINE} title={title}>
                  {title}
                </div>
              )}
              <div
                class={clsx(
                  ONE_LINE,
                  "text-[0.83em] opacity-70 @max-[180px]:hidden",
                )}
              >
                {dateText(day)}
              </div>
            </Part>
          )}
          {count.visible && (
            <Part
              {...count.part}
              class={clsx(
                "text-[length:calc(0.83*var(--base)*var(--ts))] leading-[calc(1.35*var(--lh))]",
                // Alone, the number has room for it on narrower cards too.
                event.visible
                  ? "text-end @max-[180px]:hidden"
                  : "text-start @max-[70px]:hidden",
                count.led,
              )}
            >
              <span class={days ? "opacity-70" : ACCENT_OR_YELLOW}>
                {days ? unitOf(days) : "Today"}
              </span>
            </Part>
          )}
        </li>
      ))}
    </ScrollList>
  );
}
