import type { ComponentProps } from "preact";

import { useNow } from "@/hooks/use-now";
import { LED_FONT } from "@/model/constants";
import type { Upcoming } from "@/model/countdown";
import { timeLeft, unitOf, upcoming } from "@/model/countdown";
import { cardLook, places } from "@/model/parts";
import { toDate, toDay } from "@/model/todo";
import type { CardOf, CountdownPart, PartLook } from "@/model/types";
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

interface Shown {
  visible: boolean;
  own: Partial<PartLook>;
  look: PartLook;
  part: Omit<ComponentProps<typeof Part>, "class" | "children">;
}

/** How each part is drawn. Its align is for the box around its pair. */
function partsOf(card: CardOf<"countdown">) {
  const at = places(card);
  return Object.fromEntries(
    card.data.parts.map(({ id, visible, own }, i): [string, Shown] => {
      const look = { ...cardLook(card, id), ...own, valign: at[i] };
      const { opacity, trim } = look;
      return [
        id,
        {
          visible,
          own,
          look,
          part: {
            id,
            opacity,
            trim,
            style: partCss({ ...own, align: undefined }),
          },
        },
      ];
    }),
  ) as Record<CountdownPart, Shown>;
}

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
  const { title, date, number, unit } = partsOf(card);
  if (data.look === "list")
    return <List {...{ title, date, number, unit, events, gapY }} />;
  const [next] = events;
  // The title with its date, and the number with its unit, in the order of the parts.
  const blocks = [
    { id: "title", visible: title.visible || date.visible, ...title.look },
    { id: "number", visible: number.visible || unit.visible, ...number.look },
  ].filter((b) => b.visible);
  if (data.parts[0].id === "number") blocks.reverse();

  // At both ends, the blocks share a layer, so that they never cover each other.
  const spread =
    gapY === null && blocks.map((b) => b.valign).join() === "start,end";
  // Otherwise one for each place, so that a block in the middle stays there whatever is above or below it.
  const layers = spread
    ? [{ justify: "space-between", stack: blocks }]
    : (["start", "center", "end"] as const).map((valign) => ({
        justify: FLEX[valign],
        stack: blocks.filter((b) => b.valign === valign),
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
              stack.every(
                (b) => !(b.id === "title" ? title : number).own.valign,
              ) &&
              "[@container(height<45px)]:justify-center",
          )}
          style={{
            "--at": justify,
            gap: gapY === null ? undefined : `${gapY}px`,
          }}
        >
          {stack.map(({ id }) =>
            id === "title" ? (
              <Event
                key={id}
                event={next}
                title={title}
                date={date}
                // The smallest cards only have room for the number.
                class={number.visible && "[@container(height<45px)]:hidden"}
              />
            ) : data.look === "timer" && next.days > 0 ? (
              <Timer
                key={id}
                left={timeLeft(next.day, now)}
                number={number}
                unit={unit}
              />
            ) : (
              <Days key={id} days={next.days} number={number} unit={unit} />
            ),
          )}
        </div>
      ),
  );
}

interface EventProps {
  event: Upcoming;
  title: Shown;
  date: Shown;
  class: string | false;
}

/** The title above the date. Trimmed on the outside only: the room between them stays. */
const Event = ({ event, title, date, class: hidden }: EventProps) => {
  const titled = title.visible && event.title !== "";
  return (
    <div
      class={clsx("max-w-full flex-none", hidden)}
      style={partCss({ align: title.own.align })}
    >
      {titled && (
        <Part
          {...title.part}
          trim={title.look.trim && (date.visible ? "start" : true)}
          class={clsx(
            "text-[length:calc(clamp(14px,min(8cqw,10.5cqh),34px)*var(--ts))] leading-[calc(1.35*var(--lh))]",
            title.look.trim &&
              "[@container(height<110px)]:[text-box:trim-both_cap_alphabetic]",
          )}
          style={{ ...title.part.style, fontWeight: title.look.weight }}
        >
          <div class={ONE_LINE} title={event.title}>
            {event.title}
          </div>
        </Part>
      )}
      {date.visible && (
        <Part
          {...date.part}
          trim={date.look.trim && (titled ? "end" : true)}
          class={clsx(
            "text-[length:calc(clamp(12px,min(5.5cqw,7.8cqh),24px)*var(--ts))] leading-[calc(1.35*var(--lh))]",
            title.visible && "[@container(height<110px)]:hidden",
          )}
        >
          <div class={ONE_LINE}>{dateText(event.day)}</div>
        </Part>
      )}
    </div>
  );
};

interface CountProps {
  number: Shown;
  unit: Shown;
}

/** For the box around both: the size of the number, which everything in it goes by, and that of the unit compared to it. */
const countCss = ({ number, unit }: CountProps) => ({
  "--ts": number.look.size / 100,
  "--k": unit.look.size / number.look.size,
});

interface DaysProps extends CountProps {
  days: number;
}

function Days({ days, number, unit }: DaysProps) {
  const digits = days ? two(Math.abs(days)) : "Today";
  const word = days ? unitOf(days) : "";
  const led = number.look.font === LED_FONT;
  // Estimated widths in em, so the text always fits the card.
  const digitEm = led ? 0.82 : 0.64;
  const numberEm = days ? digits.length * digitEm : 2.9;
  return (
    <div
      class="flex flex-none items-baseline text-[length:calc(min(100cqw/var(--w),(100cqw-var(--unit))/var(--n),55cqh)*var(--ts))] whitespace-nowrap tabular-nums @max-[70px]:text-[length:calc(min(100cqw/var(--n),90cqh)*var(--ts))]"
      style={{
        ...partCss({ align: number.own.align }),
        ...countCss({ number, unit }),
        "--n": numberEm,
        "--w": numberEm + word.length * 0.13 + 0.1,
        // Room for the unit at its smallest size.
        "--unit": `${word.length * 6 + 4}px`,
      }}
    >
      {number.visible && (
        <Part
          {...number.part}
          class={
            days
              ? clsx(
                  "leading-[calc(0.95*var(--lh))]",
                  number.look.trim && led && LED_TRIM,
                )
              : // Taller, for the tail of the "y".
                clsx("leading-[calc(1.2*var(--lh))]", ACCENT_OR_YELLOW)
          }
        >
          <span class="card-accent medium-stroke">{digits}</span>
        </Part>
      )}
      {unit.visible && word && (
        <Part
          {...unit.part}
          class={clsx(
            "text-[length:max(10px,calc(0.22em*var(--k)))] leading-[calc(0.95*var(--lh))]",
            number.visible && "ml-[0.35em] @max-[70px]:hidden",
          )}
        >
          {word}
        </Part>
      )}
    </div>
  );
}

const UNITS = ["days", "hours", "min", "sec"];

interface TimerProps extends CountProps {
  /** In the order of UNITS. */
  left: number[];
}

/** Narrow cards only show the days and hours, the smallest only the days. */
function Timer({ left, number, unit }: TimerProps) {
  const led = number.look.font === LED_FONT;
  const { trim } = number.look;
  return (
    <div
      class="grid w-full flex-none grid-cols-4 gap-[max(6px,2.8cqw)] text-center text-[length:calc(min(12cqw/var(--fit),19cqh)*var(--ts))] @max-[200px]:grid-cols-2 @max-[200px]:text-[length:calc(min(25cqw/var(--fit),28cqh)*var(--ts))] @max-[70px]:grid-cols-1 @max-[70px]:text-[length:calc(min(50cqw/var(--fit),60cqh)*var(--ts))]"
      style={{
        ...countCss({ number, unit }),
        // The boxes are a faint copy of the number's color.
        "--box": number.own.color ?? "currentcolor",
        "--shade": `${number.look.opacity / 10}%`,
        // From 3 digits, the days need smaller text to fit their box.
        "--fit": Math.max(1, String(left[0]).length / (led ? 2.2 : 2.75)),
      }}
    >
      {left.map((n, i) => (
        <div
          key={UNITS[i]}
          class={clsx(
            "min-w-0 rounded-[0.3em] bg-[color-mix(in_oklab,var(--box)_var(--shade),transparent)] py-[0.2em]",
            i === 1 && "@max-[70px]:hidden",
            i > 1 && "@max-[200px]:hidden",
          )}
        >
          {number.visible && (
            <Part
              {...number.part}
              trim={trim && (unit.visible ? "start" : true)}
              class={clsx(
                "leading-[calc(1.15*var(--lh))] tabular-nums",
                trim && led && LED_TRIM,
                trim &&
                  "[@container(height<45px)]:[text-box:trim-both_cap_alphabetic]",
              )}
            >
              <div class="card-accent medium-stroke">{two(n)}</div>
            </Part>
          )}
          {unit.visible && (
            <Part
              {...unit.part}
              trim={unit.look.trim && (number.visible ? "end" : true)}
              class={clsx(
                "text-[length:max(10px,calc(0.37em*var(--k)))] leading-[calc(1.35*var(--lh))]",
                number.visible && "[@container(height<45px)]:hidden",
              )}
            >
              {i === 0 && n === 1 ? "day" : UNITS[i]}
            </Part>
          )}
        </div>
      ))}
    </div>
  );
}

interface ListProps extends CountProps {
  title: Shown;
  date: Shown;
  events: Upcoming[];
  gapY: number | null;
}

/** The columns of a list, for the parts it shows. */
function columns(number: boolean, event: boolean, unit: boolean) {
  if (event && unit)
    return number
      ? "grid-cols-[auto_1fr_auto] @max-[180px]:grid-cols-[auto_1fr]"
      : "grid-cols-[1fr_auto] @max-[180px]:grid-cols-1";
  return number && (event || unit) ? "grid-cols-[auto_1fr]" : "grid-cols-1";
}

/** Every date. The numbers share a column as wide as the widest one. */
function List({ title, date, number, unit, events, gapY }: ListProps) {
  const hasEvent = title.visible || date.visible;
  if (!hasEvent && !number.visible && !unit.visible) return null;
  const ledTrim = ({ look }: Shown) =>
    look.trim && look.font === LED_FONT && LED_TRIM;
  return (
    <ScrollList
      class={clsx(
        "grid h-[calc(100%+8px)] self-start content-start gap-x-[0.7em] gap-y-[var(--gap,0.4em)] text-[length:calc(var(--base)*var(--ts))] [--base:15px] [--in:4px] @max-[180px]:gap-x-[0.5em] @max-[180px]:[--base:13px] @max-[70px]:gap-x-0 @max-[70px]:[--base:11px]",
        columns(number.visible, hasEvent, unit.visible),
      )}
      // Half above the line between two dates, half below.
      style={{ "--gap": gapY === null ? undefined : `${gapY / 2}px` }}
    >
      {events.map(({ id, title: name, day, days }) => {
        const titled = title.visible && name !== "";
        return (
          <li
            key={id}
            class={clsx(
              "col-span-full grid grid-cols-subgrid items-center border-0 border-solid not-first:border-t not-first:pt-[var(--gap,0.4em)] not-first:@max-[70px]:border-t-0",
              // The line above a dimmed date looks the same as the others.
              days < 0 ? "border-current/40 opacity-50" : "border-current/20",
            )}
          >
            {number.visible && (
              <Part
                {...number.part}
                class={clsx(
                  "text-start text-[length:calc(1.9*var(--base)*var(--ts))] leading-[calc(1.2*var(--lh))] tabular-nums medium-stroke @max-[180px]:text-[length:calc(1.5*var(--base)*var(--ts))]",
                  ledTrim(number),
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
            {hasEvent && (
              <div class="min-w-0 text-start">
                {titled && (
                  <Part
                    {...title.part}
                    trim={title.look.trim && (date.visible ? "start" : true)}
                    class={clsx(
                      "text-start text-[length:calc(var(--base)*var(--ts))] leading-[calc(1.35*var(--lh))]",
                      title.look.trim &&
                        "@max-[180px]:[text-box:trim-both_cap_alphabetic]",
                      ledTrim(title),
                    )}
                  >
                    <div class={ONE_LINE} title={name}>
                      {name}
                    </div>
                  </Part>
                )}
                {date.visible && (
                  <Part
                    {...date.part}
                    trim={date.look.trim && (titled ? "end" : true)}
                    class={clsx(
                      "text-start text-[length:calc(0.83*var(--base)*var(--ts))] leading-[calc(1.35*var(--lh))]",
                      title.visible && "@max-[180px]:hidden",
                      !titled && ledTrim(date),
                    )}
                  >
                    <div class={ONE_LINE}>{dateText(day)}</div>
                  </Part>
                )}
              </div>
            )}
            {unit.visible && (
              <Part
                {...unit.part}
                // "Today" isn't as faint as the units.
                opacity={
                  days
                    ? unit.look.opacity
                    : Math.min(100, unit.look.opacity / 0.7)
                }
                class={clsx(
                  "text-[length:calc(0.83*var(--base)*var(--ts))] leading-[calc(1.35*var(--lh))]",
                  hasEvent
                    ? "text-end @max-[180px]:hidden"
                    : // Beside the number alone, there is room for it on narrower cards too.
                      clsx(
                        "text-start",
                        number.visible && "@max-[70px]:hidden",
                      ),
                  ledTrim(unit),
                )}
              >
                <span class={days ? undefined : ACCENT_OR_YELLOW}>
                  {days ? unitOf(days) : "Today"}
                </span>
              </Part>
            )}
          </li>
        );
      })}
    </ScrollList>
  );
}
