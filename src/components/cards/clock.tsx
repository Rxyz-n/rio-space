import { useNow } from "@/hooks/use-now";
import { LED_FONT } from "@/model/constants";
import type { CardData, CardOf, Style } from "@/model/types";
import { clsx, two } from "@/utils";
import { LED_TRIM, SECONDARY, TRIM } from "./styles";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

interface Props {
  card: CardOf<"clock">;
}

export function Clock({ card }: Props) {
  const { data } = card;
  const { gapY, text } = card.style;
  const now = useNow(data.seconds);
  return (
    <>
      {data.face === "analog" ? (
        <Dial now={now} data={data} />
      ) : (
        <Digits now={now} data={data} text={text} />
      )}
      {data.showDate && (
        <div
          class={clsx(
            "mt-[var(--gap,0.4em)] text-[length:calc(clamp(10px,min(6.4cqw,12.8cqh),34px)*var(--ts))] leading-[calc(1.2*var(--lh))] first-letter:uppercase",
            // Keeps the attention on the digits of a digital display.
            data.face === "led" && SECONDARY,
            text.trim && TRIM,
          )}
          style={{ "--gap": gapY === null ? undefined : `${gapY}px` }}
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

interface DigitsProps extends FaceProps {
  text: Style["text"];
}

function Digits({ now, data, text }: DigitsProps) {
  const h = now.getHours();
  const led = data.face === "led";
  const parts = [two(data.hour12 ? h % 12 || 12 : h), two(now.getMinutes())];
  if (data.seconds) parts.push(two(now.getSeconds()));
  const time = parts.join(":");
  // Estimated width of the time string in em, so the text always fits the card.
  const segments = led || text.font === LED_FONT;
  const digits = segments ? [3.5, 5.35] : [3.05, 4.8];
  const widthEm = digits[data.seconds ? 1 : 0] + (data.hour12 ? 1 : 0);
  return (
    <div
      class={clsx(
        "card-accent leading-(--lh) whitespace-nowrap tabular-nums",
        led
          ? "text-[length:calc(min(100cqw/var(--w),50cqh)*var(--ts))]"
          : "text-[length:calc(min(100cqw/var(--w),62cqh)*var(--ts))]",
        text.trim && TRIM,
        text.trim && segments && LED_TRIM,
      )}
      style={{ "--w": widthEm }}
    >
      {led ? (
        <span class="relative inline-block font-led">
          {/* The unlit segments, like on a real display. */}
          <span class="unlit" aria-hidden="true">
            {data.seconds ? "88:88:88" : "88:88"}
          </span>
          <span class="absolute top-0 right-0">{time}</span>
        </span>
      ) : (
        time
      )}
      {data.hour12 && (
        <small class="text-[0.4em]"> {h < 12 ? "AM" : "PM"}</small>
      )}
    </div>
  );
}

const TICKS = Array.from({ length: 60 }, (_, i) => i);

function Dial({ now, data }: FaceProps) {
  const [h, m, s] = [now.getHours(), now.getMinutes(), now.getSeconds()];
  const hand = (degrees: number, length: number, width: number) => (
    <line y2={-length} stroke-width={width} transform={`rotate(${degrees})`} />
  );
  return (
    <svg
      class={clsx(
        "block flex-none self-center",
        data.showDate
          ? "size-[calc(min(100cqw,74cqh)*var(--ts))]"
          : "size-[calc(min(100cqw,100cqh)*var(--ts))]",
      )}
      viewBox="-50 -50 100 100"
      stroke="currentColor"
      stroke-linecap="round"
      role="img"
      aria-label={`${two(h)}:${two(m)}`}
    >
      {TICKS.map((i) => (
        <line
          key={i}
          y1={-48}
          y2={i % 5 ? -46 : -42}
          stroke-width={i % 5 ? 0.6 : 1.6}
          transform={`rotate(${i * 6})`}
        />
      ))}
      <g class="card-accent" stroke="currentColor">
        {hand((h % 12) * 30 + m / 2, 26, 4)}
        {hand(m * 6, 38, 2.6)}
        {data.seconds && hand(s * 6, 41, 1)}
        <circle r="2.4" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}
