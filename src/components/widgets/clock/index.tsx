import {
  LED_TRIM,
  SECONDARY,
  TRIM,
  TRIM_END,
  TRIM_START,
} from "@/components/shared/styles";
import { useNow } from "@/hooks/use-now";
import { LED_FONT } from "@/model/constants";
import type { CardData, CardOf, Style } from "@/model/types";
import { clsx, two } from "@/utils";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const weekdayName = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const monthName = new Intl.DateTimeFormat("en-US", { month: "long" });
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SIXTY = Array.from({ length: 60 }, (_, i) => i);

interface Props {
  card: CardOf<"clock">;
}

export function Clock({ card }: Props) {
  const { data } = card;
  const { text } = card.style;
  const now = useNow(data.seconds);
  if (data.face === "led")
    return <Digital now={now} data={data} trim={text.trim} />;
  if (data.face === "analog")
    return <Analog now={now} data={data} text={text} />;
  return (
    <>
      <Digits now={now} data={data} text={text} />
      {data.showDate && (
        <div
          class={clsx(
            "mt-[var(--gy,calc(0.4em*var(--lh)))] text-[length:calc(clamp(10px,min(6.4cqw,12.8cqh),34px)*var(--ts))] leading-[calc(1.2*var(--lh))] first-letter:uppercase",
            text.trim && TRIM,
          )}
        >
          {dateFormat.format(now)}
        </div>
      )}
    </>
  );
}

interface FaceProps {
  now: Date;
  data: CardData["clock"];
}

function timeOf(now: Date, data: CardData["clock"]) {
  const h = now.getHours();
  const parts = [two(data.hour12 ? h % 12 || 12 : h), two(now.getMinutes())];
  if (data.seconds) parts.push(two(now.getSeconds()));
  return parts.join(":");
}

/** Estimated width of the time in em, so it always fits the card. */
function widthOf(data: CardData["clock"], segments: boolean) {
  const digits = segments ? [3.5, 5.35] : [3.05, 4.8];
  return digits[data.seconds ? 1 : 0] + (data.hour12 ? 1 : 0);
}

function HalfDay({ now }: { now: Date }) {
  return (
    <small class="text-[0.4em]"> {now.getHours() < 12 ? "AM" : "PM"}</small>
  );
}

interface DigitsProps extends FaceProps {
  text: Style["text"];
}

function Digits({ now, data, text }: DigitsProps) {
  const segments = text.font === LED_FONT;
  return (
    <div
      class={clsx(
        "card-accent text-[length:calc(min(100cqw/var(--w),62cqh)*var(--ts))] leading-(--lh) whitespace-nowrap tabular-nums",
        text.trim && TRIM,
        text.trim && segments && LED_TRIM,
      )}
      style={{ "--w": widthOf(data, segments) }}
    >
      {timeOf(now, data)}
      {data.hour12 && <HalfDay now={now} />}
    </div>
  );
}

interface DigitalProps extends FaceProps {
  trim: boolean;
}

/** A digital display: the days of the week with today lit, the time, and a bar of the minute's seconds, or of the hour's minutes when seconds are off. */
function Digital({ now, data, trim }: DigitalProps) {
  const today = (now.getDay() + 6) % 7;
  const passed = data.seconds ? now.getSeconds() : now.getMinutes();
  return (
    <>
      {data.showDate && (
        <div class="mb-[var(--gy,calc(max(8px,8cqh)*var(--lh)))] flex w-full flex-none items-center justify-between text-[length:calc(clamp(9px,min(3.9cqw,8cqh),20px)*var(--ts))] leading-(--lh) font-semibold tracking-[0.04em] whitespace-nowrap uppercase [@container(height<40px)]:hidden">
          {WEEK.map((day, i) =>
            i === today ? (
              <span key={day} class={clsx("card-accent", trim && TRIM)}>
                {day}
              </span>
            ) : (
              <span
                key={day}
                class={clsx(
                  "opacity-(--soft) [@container(width<200px)]:hidden",
                  trim && TRIM,
                )}
                aria-hidden="true"
              >
                {day}
              </span>
            ),
          )}
          <span
            class={clsx(
              "flex items-center gap-[0.2em] font-led leading-none font-normal tracking-normal",
              SECONDARY,
            )}
          >
            <span class={clsx(TRIM, LED_TRIM)}>{two(now.getMonth() + 1)}</span>
            {/* The font of the display is only used for digits. */}
            <span class="h-[0.12em] w-[0.45em] bg-current" />
            <span class={clsx(TRIM, LED_TRIM)}>{two(now.getDate())}</span>
          </span>
        </div>
      )}
      <div
        class={clsx(
          "flex-none leading-(--lh) whitespace-nowrap",
          data.showDate
            ? "text-[length:calc(min(100cqw/var(--w),48cqh)*var(--ts))]"
            : "text-[length:calc(min(100cqw/var(--w),66cqh)*var(--ts))]",
          // Alone in the card: see the parts above and below.
          "[@container(height<40px)]:text-[length:calc(min(100cqw/var(--w),90cqh)*var(--ts))]",
          trim && TRIM,
          trim && LED_TRIM,
        )}
        style={{ "--w": widthOf(data, true) }}
      >
        <span class="relative inline-block font-led">
          {/* The unlit segments, like on a real display. */}
          <span
            class="unlit [@container(width<160px)]:invisible"
            aria-hidden="true"
          >
            {data.seconds ? "88:88:88" : "88:88"}
          </span>
          <span class="card-accent absolute top-0 right-0">
            {timeOf(now, data)}
          </span>
        </span>
        {data.hour12 && (
          <span class="card-accent">
            <HalfDay now={now} />
          </span>
        )}
      </div>
      <div
        class="mt-[var(--gy,calc(max(8px,8cqh)*var(--lh)))] flex h-[max(5px,5cqh)] w-full flex-none gap-[max(1px,0.4cqw)] [@container(height<60px)]:hidden"
        aria-hidden="true"
      >
        {SIXTY.map((i) => (
          <span
            key={i}
            class={clsx(
              "flex-1 rounded-[1px]",
              i < passed ? "bg-(--card-accent)" : "bg-current/(--faint)",
            )}
          />
        ))}
      </div>
    </>
  );
}

interface AnalogProps extends FaceProps {
  text: Style["text"];
}

/** The dial with the date beside it, or below it in cards that are not wide enough. The date is on one line there and in low cards. */
function Analog({ now, data, text }: AnalogProps) {
  if (!data.showDate)
    return (
      <Dial
        now={now}
        data={data}
        size="self-center size-[calc(min(100cqw,100cqh)*var(--ts))]"
      />
    );
  const bold = { fontWeight: Math.max(600, text.weight) };
  const [weekday, month] = [weekdayName.format(now), monthName.format(now)];
  return (
    <div class="flex flex-none flex-col items-center gap-[var(--gy,calc(8cqh*var(--lh)))] self-center leading-(--lh) whitespace-nowrap [@container(aspect-ratio>=1.7)]:flex-row [@container(aspect-ratio>=1.7)]:gap-[var(--gx,7cqw)] [@container(aspect-ratio>=1.7)]:[align-self:var(--ax)]">
      <Dial
        now={now}
        data={data}
        size="size-[calc(min(100cqw,80cqh)*var(--ts))] [@container(aspect-ratio>=1.7)]:size-[calc(100cqh*var(--ts))]"
      />
      <div
        class={clsx(
          "text-[length:calc(clamp(10px,min(11cqw,11cqh),30px)*var(--ts))] [@container(aspect-ratio>=1.7)_and_(height>=60px)]:hidden",
          text.trim && TRIM,
        )}
      >
        <span style={bold}>{weekday.slice(0, 3)}</span>{" "}
        <span class={SECONDARY}>
          {month.slice(0, 3)} {now.getDate()}
        </span>
      </div>
      <div class="hidden text-[length:calc(min(6.4cqw,13cqh)*var(--ts))] [@container(aspect-ratio>=1.7)_and_(height>=60px)]:block">
        <div class={text.trim ? TRIM : TRIM_END} style={bold}>
          {weekday}
        </div>
        <div
          class={clsx(
            "my-[calc(0.24em*var(--lh))] text-[3em] tracking-[-0.03em]",
            TRIM,
          )}
          style={bold}
        >
          {now.getDate()}
        </div>
        <div class={clsx(SECONDARY, text.trim ? TRIM : TRIM_START)}>
          {month}
        </div>
      </div>
    </div>
  );
}

const NUMBERS = [
  [12, 0, -30],
  [3, 30, 0],
  [6, 0, 30],
  [9, -30, 0],
];

interface DialProps extends FaceProps {
  size: string;
}

/** The ticks around it are lit up to the current minute. */
function Dial({ now, data, size }: DialProps) {
  const [h, m, s] = [now.getHours(), now.getMinutes(), now.getSeconds()];
  const hand = (degrees: number, length: number, width: number, tail = 0) => (
    <line
      y1={tail}
      y2={-length}
      stroke-width={width}
      transform={`rotate(${degrees})`}
    />
  );
  return (
    <svg
      class={clsx("block flex-none", size)}
      viewBox="-50 -50 100 100"
      stroke="currentColor"
      stroke-linecap="round"
      role="img"
      aria-label={`${two(h)}:${two(m)}`}
    >
      <circle r="37" class="fill-current/(--faint)" stroke="none" />
      {SIXTY.map((i) => (
        <line
          key={i}
          class={i <= m ? "card-accent" : "opacity-(--soft)"}
          y1={-48.5}
          y2={i % 5 ? -44.5 : -42}
          stroke-width={i % 5 ? 1.3 : 2.2}
          transform={`rotate(${i * 6})`}
        />
      ))}
      <g
        fill="currentColor"
        stroke="none"
        font-size="8"
        font-weight="600"
        text-anchor="middle"
        dominant-baseline="central"
      >
        {NUMBERS.map(([n, x, y]) => (
          <text key={n} x={x} y={y}>
            {n}
          </text>
        ))}
      </g>
      <g class="card-accent">
        {hand((h % 12) * 30 + m / 2, 19, 4.6)}
        {hand(m * 6, 29, 3)}
      </g>
      {data.seconds && hand(s * 6, 33, 0.9, 8)}
      <circle r="2.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
