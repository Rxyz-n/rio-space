import type { TargetedPointerEvent } from "preact";

import { ScrollList } from "@/components/shared/list-parts";
import { ONE_LINE, SECONDARY, TRIMMED } from "@/components/shared/styles";
import { useSize } from "@/hooks/use-size";
import type { City } from "@/model/types";
import { clsx } from "@/utils";
import type { DayPiece } from "./model";
import {
  cityTime,
  dayAround,
  MAX_SHIFT,
  MINUTE,
  shiftAt,
  shiftText,
} from "./model";
import type { LookProps } from "./world-clock-parts";
import { bold, DayIcon, offsetHere } from "./world-clock-parts";

/** Width from which a city is on one line, px at the usual text size. */
const WIDE = 420;
/** How strong the accent color is at night, at dawn or dusk, in low sun and by day. */
const LIGHTS = ["--faint", "--soft", "--press", "--edge"];

const lightCss = ({ spans }: DayPiece) => {
  const stops = spans.map(
    ({ light, from, to }) =>
      `color-mix(in srgb, var(--card-accent) var(${LIGHTS[light]}), transparent) ${from}% ${to}%`,
  );
  return `linear-gradient(90deg, ${stops.join(", ")})`;
};

interface Props extends LookProps {
  /** Minutes from now to the time shown. */
  shift: number;
  onShift: (minutes: number) => void;
}

/** A day around now for each city, with one line through them that goes with the pointer. */
export function WorldClockDaylight({
  cities,
  now,
  style,
  shift,
  onShift,
}: Props) {
  const { ref, size } = useSize();
  const width = size ? size.w / (style.text.size / 100) : 0;
  const follow = (e: TargetedPointerEvent<HTMLElement>) => {
    // The bands are all in the same place, from left to right.
    const band = e.currentTarget.querySelector("[data-band]");
    if (!band) return;
    const { left, width } = band.getBoundingClientRect();
    onShift(shiftAt((e.clientX - left) / width));
  };
  return (
    <div
      ref={ref}
      class="relative min-h-0 flex-1 rounded-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-current"
      onPointerMove={follow}
      onPointerLeave={() => onShift(0)}
    >
      {/* The same with the arrow keys. */}
      <input
        type="range"
        class="sr-only"
        min={-MAX_SHIFT}
        max={MAX_SHIFT}
        step={15}
        value={shift}
        aria-label="See another time"
        aria-valuetext={shiftText(shift)}
        onInput={(e) => onShift(Number(e.currentTarget.value))}
        onBlur={() => onShift(0)}
      />
      {size && (
        <ScrollList
          class={clsx(
            "flex h-[calc(100%+2*var(--in))] flex-col gap-(--row) [--in:4px] [justify-content:safe_var(--ay)]",
            width >= WIDE
              ? "[--row:var(--gy,0.35em)]"
              : "[--row:var(--gy,0.65em)]",
          )}
        >
          {cities.map((city) => (
            <Row
              key={city.id}
              city={city}
              now={now}
              style={style}
              shift={shift}
              width={width}
            />
          ))}
        </ScrollList>
      )}
    </div>
  );
}

interface RowProps extends Omit<LookProps, "cities"> {
  city: City;
  shift: number;
  /** Of the list, px at the card's text size. */
  width: number;
}

function Row({ city, now, style, shift, width }: RowProps) {
  // Everything on one line.
  const wide = width >= WIDE;
  const at = now + shift * MINUTE;
  const { time, ahead, weekday, isDay } = cityTime(city, at, offsetHere(at));
  return (
    <li
      class={clsx(
        "grid flex-[1_0_auto]",
        wide
          ? "max-h-[3em] grid-cols-[7.7em_minmax(0,1fr)_auto] items-center gap-x-[1em]"
          : "max-h-[3.3em] grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_minmax(0.9em,1fr)] gap-x-[0.5em] gap-y-[0.25em]",
      )}
    >
      <div
        class={clsx(
          "min-w-0",
          wide
            ? "leading-[calc(1.07*var(--lh))]"
            : "flex items-baseline gap-[0.4em]",
        )}
      >
        <div
          class={clsx(ONE_LINE, "min-w-0", !wide && TRIMMED)}
          style={{ fontWeight: Math.max(600, style.text.weight) }}
          title={city.name}
        >
          {city.name}
        </div>
        {width >= 270 && (
          <div
            class={clsx(
              "flex-none text-[0.8em] whitespace-nowrap",
              SECONDARY,
              !wide && TRIMMED,
            )}
          >
            {ahead}
            {weekday && ` · ${weekday}`}
          </div>
        )}
      </div>
      <div
        class={clsx(
          "flex items-center justify-end gap-[0.4em]",
          wide && "order-1 min-w-[5.4em]",
        )}
      >
        {width >= 160 && <DayIcon isDay={isDay} />}
        <span
          class={clsx(
            "card-accent leading-[calc(1.2*var(--lh))] tabular-nums",
            wide ? "text-[1.33em]" : "text-[1.13em]",
            TRIMMED,
          )}
          style={bold(style.text)}
        >
          {time}
        </span>
      </div>
      <div
        data-band
        class={clsx(
          "relative flex gap-[3px]",
          wide ? "items-center self-stretch" : "col-span-2",
        )}
      >
        {dayAround(city, now).map((piece, i) => (
          <span
            key={i}
            class={clsx("rounded-[4px]", wide ? "h-[1.45em]" : "h-full")}
            style={{ flex: `${piece.length} 1 0`, background: lightCss(piece) }}
          />
        ))}
        <span
          class={clsx(
            "absolute w-[2px] -translate-x-1/2 bg-(--card-accent)",
            wide
              ? "inset-y-[calc(var(--row)/-2)]"
              : "-inset-y-[3px] rounded-full",
          )}
          style={{ left: `${50 + (shift / MAX_SHIFT) * 50}%` }}
        />
      </div>
    </li>
  );
}
