import type { ComponentProps } from "preact";

import { useNow } from "@/hooks/use-now";
import { LED_FONT } from "@/model/constants";
import { cardLook, hasFont, places } from "@/model/parts";
import type { CardData, CardOf, PartLook } from "@/model/types";
import { clsx, two } from "@/utils";
import { FLEX, partCss } from "@/utils/style";
import { Part } from "./part";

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
  const { gapY } = card.style;
  const now = useNow(data.seconds);
  const at = places(card);
  const shown = data.parts
    .map((p, i) => ({
      ...p,
      look: { ...cardLook(card, p.id), ...p.own, valign: at[i] },
    }))
    .filter((p) => p.visible);

  // One layer for each place, so that a part in the middle stays there whatever is above or below it.
  return (["start", "center", "end"] as const).map((valign) => {
    const stack = shown.filter((p) => p.look.valign === valign);
    return (
      stack.length > 0 && (
        <div
          key={valign}
          class="absolute inset-0 flex flex-col [align-items:var(--ax)]"
          style={{
            justifyContent: FLEX[valign],
            gap: gapY === null ? undefined : `${gapY}px`,
          }}
        >
          {stack.map(({ id, own, look }, i) => {
            const shared = {
              key: id,
              id,
              opacity: look.opacity,
              trim: look.trim,
              // A font chosen for another face is kept, but doesn't show on this one.
              style: partCss(
                hasFont(card, id)
                  ? own
                  : { ...own, font: undefined, weight: undefined },
              ),
            };
            if (id === "date")
              return (
                <Part
                  {...shared}
                  class={clsx(
                    "text-[length:calc(clamp(10px,min(6.4cqw,12.8cqh),34px)*var(--ts))] leading-[calc(1.2*var(--lh))] first-letter:uppercase",
                    gapY === null &&
                      (i > 0 ? "mt-[0.4em]" : stack.length > 1 && "mb-[0.4em]"),
                  )}
                >
                  {dateFormat.format(now)}
                </Part>
              );
            return data.face === "analog" ? (
              <Part
                {...shared}
                class={clsx(
                  "flex-none self-center",
                  stack.length > 1
                    ? "size-[calc(min(100cqw,74cqh)*var(--ts))]"
                    : shown.length > 1
                      ? // Room for the date both above and below, since the dial may be in the middle.
                        "size-[calc(min(100cqw,68cqh)*var(--ts))]"
                      : "size-[calc(min(100cqw,100cqh)*var(--ts))]",
                )}
              >
                <Dial now={now} data={data} />
              </Part>
            ) : (
              <Digits
                key={id}
                now={now}
                data={data}
                look={look}
                part={shared}
              />
            );
          })}
        </div>
      )
    );
  });
}

interface FaceProps {
  now: Date;
  data: CardData["clock"];
}

interface DigitsProps extends FaceProps {
  look: PartLook;
  part: Omit<ComponentProps<typeof Part>, "class" | "children">;
}

function Digits({ now, data, look, part }: DigitsProps) {
  const h = now.getHours();
  const led = data.face === "led";
  const parts = [two(data.hour12 ? h % 12 || 12 : h), two(now.getMinutes())];
  if (data.seconds) parts.push(two(now.getSeconds()));
  const time = parts.join(":");
  // Estimated width of the time string in em, so the text always fits the card.
  const segments = led || look.font === LED_FONT;
  const digits = segments ? [3.5, 5.35] : [3.05, 4.8];
  const widthEm = digits[data.seconds ? 1 : 0] + (data.hour12 ? 1 : 0);
  return (
    <Part
      {...part}
      class={clsx(
        "card-accent leading-(--lh) whitespace-nowrap tabular-nums",
        led
          ? "text-[length:calc(min(100cqw/var(--w),50cqh)*var(--ts))]"
          : "text-[length:calc(min(100cqw/var(--w),62cqh)*var(--ts))]",
        // These digits are 1em tall, more than the capitals that the box is cut to.
        look.trim &&
          segments &&
          "supports-[text-box:trim-both_cap_alphabetic]:pt-[calc(1em-1cap)]",
      )}
      style={{ ...part.style, "--w": widthEm }}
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
    </Part>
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
      class="block"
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
