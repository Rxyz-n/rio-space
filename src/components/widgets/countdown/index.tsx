import { ScrollList } from "@/components/shared/list-parts";
import { Message } from "@/components/shared/message";
import {
  ONE_LINE,
  SECONDARY,
  TEXT,
  TRIM,
  TRIM_END,
  TRIM_START,
  TRIMMED,
} from "@/components/shared/styles";
import { useNow } from "@/hooks/use-now";
import { LED_FONT } from "@/model/constants";
import type { CardOf, Style } from "@/model/types";
import { clsx, two } from "@/utils";
import { toDate, toDay } from "@/utils/date";
import type { Upcoming } from "./model";
import { timeLeft, unitOf, upcoming } from "./model";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateText = (day: string) => dateFormat.format(toDate(day));
/** Without the year, for the list. */
const shortFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

interface Props {
  card: CardOf<"countdown">;
}

export function Countdown({ card }: Props) {
  const { data } = card;
  const { gapX, gapY, text } = card.style;
  const now = useNow(data.look === "timer");
  const events = upcoming(data.dates, toDay(now));
  if (!events.length)
    return (
      <Message
        icon="hourglass"
        title="No dates yet"
        text="Add one in Content"
      />
    );
  if (data.look === "list") return <List events={events} font={text.font} />;
  const [next] = events;
  return (
    <div
      class={clsx(
        "flex size-full flex-col [align-items:var(--ax)] [justify-content:safe_var(--ay)]",
        // At both ends of the card until there is a gap.
        gapY === null && "*:first:mb-auto",
        "gap-[var(--gy)]",
      )}
    >
      <Event event={next} text={text} />
      {data.look === "timer" && next.days > 0 ? (
        <Timer left={timeLeft(next.day, now)} gapX={gapX} font={text.font} />
      ) : (
        <Days days={next.days} font={text.font} />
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

/** Width of a tile with the gap after it, in em. */
const TILE_EM = 0.95;

interface TilesProps {
  /** Each character gets a tile. */
  text: string;
  /** What screen readers say instead. */
  label: string;
  /** Tiles full of the accent color, for today. */
  solid?: boolean;
  font: string;
}

const Tiles = ({ text, label, solid, font }: TilesProps) => (
  <span
    class="flex flex-none gap-[0.07em] leading-none font-semibold tabular-nums"
    role="img"
    aria-label={label}
  >
    {[...text].map((char, i) => (
      <span
        key={i}
        class={clsx(
          "grid h-[calc(1.36em*var(--lh))] w-[0.88em] place-items-center rounded-[0.14em]",
          solid
            ? "bg-(--card-accent) text-(--page-text)"
            : "card-accent bg-(--card-accent)/(--soft)",
          // Its digits are higher up in their line than those of other fonts.
          font === LED_FONT && "pt-[0.3em]",
        )}
      >
        {char}
      </span>
    ))}
  </span>
);

const daysLabel = (days: number) =>
  days ? `${Math.abs(days)} ${unitOf(days)}` : "Today";

interface DaysProps {
  font: string;
  days: number;
}

function Days({ days, font }: DaysProps) {
  const number = days ? two(Math.abs(days)) : "TODAY";
  const unit = days ? unitOf(days) : "";
  const tiles = number.length * TILE_EM;
  return (
    <div
      class="flex flex-none items-end gap-[0.18em] text-[length:calc(min(100cqw/var(--w),(100cqw-var(--unit))/var(--n),40cqh)*var(--ts))] whitespace-nowrap [@container(height<45px)_and_(width>=70px)]:text-[length:calc(min(100cqw/var(--w),(100cqw-var(--unit))/var(--n),70cqh)*var(--ts))] @max-[70px]:text-[length:calc(min(100cqw/var(--n),70cqh)*var(--ts))]"
      // Estimated widths, so that it always fits the card.
      style={{
        "--n": tiles + 0.18,
        "--w": tiles + 0.18 + unit.length * 0.16,
        // Room for the unit at its smallest size.
        "--unit": `${unit.length * 6}px`,
      }}
    >
      <Tiles text={number} label={daysLabel(days)} solid={!days} font={font} />
      {unit && (
        <span
          class={clsx(
            "text-[length:max(10px,0.26em)] leading-none @max-[70px]:hidden",
            SECONDARY,
            TRIMMED,
          )}
          aria-hidden="true"
        >
          {unit}
        </span>
      )}
    </div>
  );
}

const UNITS = ["days", "hours", "min", "sec"];

interface TimerProps {
  font: string;
  /** In the order of UNITS. */
  left: number[];
  gapX: Style["gapX"];
}

/** Narrow cards only show the days and hours, the smallest only the days. Spread over the card until there is a gap. */
function Timer({ left, gapX, font }: TimerProps) {
  const auto = gapX === null;
  /** Width of the first units in em, with the least room between them while automatic. */
  const width = (units: number) =>
    left.slice(0, units).reduce((sum, n) => sum + two(n).length, 0) * TILE_EM +
    (auto ? (units - 1) * 0.4 : 0);
  return (
    <div
      class={clsx(
        "flex w-full flex-none gap-(--gap) text-[length:calc(min((100cqw-3*var(--gap))/var(--four),29cqh)*var(--ts))] @max-[200px]:text-[length:calc(min((100cqw-var(--gap))/var(--two),32cqh)*var(--ts))] @max-[70px]:text-[length:calc(min(100cqw/var(--one),32cqh)*var(--ts))] [@container(height<45px)_and_(width<70px)]:text-[length:calc(min(100cqw/var(--one),70cqh)*var(--ts))] [@container(height<45px)_and_(width>=200px)]:text-[length:calc(min((100cqw-3*var(--gap))/var(--four),70cqh)*var(--ts))]",
        auto ? "justify-between" : "[justify-content:var(--ax)]",
      )}
      style={{
        "--gap": auto ? "0px" : `min(${gapX}px, 12cqw)`,
        "--four": width(4),
        "--two": width(2),
        "--one": width(1),
      }}
    >
      {left.map((n, i) => {
        const unit = i === 0 && n === 1 ? "day" : UNITS[i];
        return (
          <div
            key={UNITS[i]}
            class={clsx(
              "flex flex-none flex-col items-center",
              i === 1 && "@max-[70px]:hidden",
              i > 1 && "@max-[200px]:hidden",
            )}
          >
            <Tiles text={two(n)} label={`${n} ${unit}`} font={font} />
            <span
              class={clsx(
                "mt-[0.4em] text-[length:max(10px,0.36em)] leading-none [@container(height<45px)]:hidden",
                SECONDARY,
                TRIMMED,
              )}
              aria-hidden="true"
            >
              {unit}
            </span>
          </div>
        );
      })}
    </div>
  );
}

interface ListProps {
  font: string;
  events: Upcoming[];
}

/** Every date. The numbers have as many digits as the longest one, so that they line up. */
function List({ events, font }: ListProps) {
  const digits = Math.max(
    ...events.map(({ days }) => two(Math.abs(days)).length),
  );
  return (
    <div
      class={clsx(
        "flex size-full flex-col [justify-content:safe_var(--ay)] @max-[180px]:text-[length:calc(13px*var(--ts))]",
        TEXT,
      )}
    >
      <ScrollList class="flex min-h-0 flex-col [--in:4px] gap-[var(--gy,0.75em)]">
        {events.map(({ id, title, day, days }) => (
          <li
            key={id}
            class={clsx(
              "flex flex-none items-center gap-[var(--gx,0.7em)]",
              days < 0 && "opacity-50",
            )}
          >
            <div class={clsx("min-w-0 flex-1 text-start", TRIMMED)}>
              {title && (
                <div class={ONE_LINE} title={title}>
                  {title}
                </div>
              )}
              <div
                class={clsx(
                  "text-[0.8em]",
                  ONE_LINE,
                  days ? SECONDARY : "card-accent",
                  title && "@max-[180px]:hidden",
                )}
                title={dateText(day)}
              >
                {days
                  ? `${unitOf(days)} · ${shortFormat.format(toDate(day))}`
                  : "Today"}
              </div>
            </div>
            <div
              class="text-[length:min(1.45em,70cqw/var(--n))]"
              style={{ "--n": digits * TILE_EM }}
            >
              <Tiles
                text={String(Math.abs(days)).padStart(digits, "0")}
                label={daysLabel(days)}
                solid={!days}
                font={font}
              />
            </div>
          </li>
        ))}
      </ScrollList>
    </div>
  );
}
