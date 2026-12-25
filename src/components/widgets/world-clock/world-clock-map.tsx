import { useState } from "preact/hooks";

import { ScrollList } from "@/components/shared/list-parts";
import { ONE_LINE, SECONDARY, TRIMMED } from "@/components/shared/styles";
import { useSize } from "@/hooks/use-size";
import { clsx } from "@/utils";
import { cityTime, MAP, mapDots, onMap } from "./model";
import type { LookProps } from "./world-clock-parts";
import { bold, DayIcon, offsetHere } from "./world-clock-parts";

/** The land at night, at dawn or dusk, in low sun and by day. Dots are small, so the dark ones are a step stronger than the bands of "daylight". */
const LIGHTS = [
  "stroke-(--card-accent)/(--soft)",
  "stroke-(--card-accent)/(--hover)",
  "stroke-(--card-accent)/(--press)",
  "stroke-(--card-accent)/(--edge)",
];

/** The world in dots, stronger where it is day, and the times from west to east: beside it on wide cards, else below. */
export function WorldClockMap({ cities, now, style }: LookProps) {
  const { ref, size } = useSize();
  /** Id of the city under the pointer. */
  const [pointed, setPointed] = useState("");
  const { w, h } = size ?? { w: 0, h: 0 };
  const scale = style.text.size / 100;
  const beside = w >= 420 * scale && w >= h * 2;
  /** Low cards only have room for the times. */
  const mapped = h >= 110 * scale;
  const sorted = cities.toSorted((a, b) => a.lon - b.lon);
  return (
    <div
      ref={ref}
      class={clsx(
        "flex min-h-0 flex-1",
        beside ? "items-center gap-[1.6em]" : "flex-col gap-[0.6em]",
      )}
    >
      {mapped && (
        <svg
          class={clsx(
            "block min-h-0 min-w-0 flex-1 overflow-visible",
            beside && "max-h-full",
          )}
          viewBox={`0 0 ${MAP.w} ${MAP.h}`}
          fill="none"
          stroke-width="0.78"
          stroke-linecap="round"
          role="img"
          aria-label="Where it is day now"
        >
          {mapDots(cities, now).map((d, i) => (
            <path key={i} d={d} class={LIGHTS[i]} />
          ))}
          {sorted.map((city) => {
            const { x, y } = onMap(city);
            return (
              <circle
                key={city.id}
                class="fill-(--card-accent) motion-safe:transition-[r] motion-safe:duration-150"
                cx={x}
                cy={y}
                r={city.id === pointed ? 2 : 1.3}
              />
            );
          })}
        </svg>
      )}
      {size && (
        <div
          class={clsx(
            "flex flex-col",
            beside
              ? "h-full w-[9.4em] flex-none"
              : mapped
                ? "max-h-3/5 flex-none"
                : "min-h-0 flex-1",
          )}
        >
          <ScrollList
            class={clsx(
              "min-h-0 [--in:4px]",
              beside
                ? "flex flex-1 flex-col gap-[var(--gy,0.2em)] [justify-content:safe_var(--ay)]"
                : "grid grid-cols-[repeat(auto-fit,minmax(4.9em,auto))] justify-between gap-x-[var(--gx,0.6em)] gap-y-[var(--gy,0.4em)]",
            )}
          >
            {sorted.map((city) => {
              const { time, isDay } = cityTime(city, now, offsetHere(now));
              return (
                <li
                  key={city.id}
                  class={clsx(
                    "min-w-0",
                    beside &&
                      "flex max-h-[2.8em] flex-[1_0_auto] items-center justify-between gap-[0.6em]",
                  )}
                  onPointerEnter={() => setPointed(city.id)}
                  onPointerLeave={() => setPointed("")}
                >
                  <div
                    class={clsx(
                      "flex min-w-0 items-center gap-[0.3em] text-[0.82em]",
                      SECONDARY,
                    )}
                  >
                    <DayIcon isDay={isDay} />
                    <span
                      class={clsx(ONE_LINE, "min-w-0", TRIMMED)}
                      title={city.name}
                    >
                      {city.name}
                    </span>
                  </div>
                  <div
                    class="card-accent flex-none text-[1.2em] leading-[calc(1.25*var(--lh))] tabular-nums"
                    style={bold(style.text)}
                  >
                    {time}
                  </div>
                </li>
              );
            })}
          </ScrollList>
        </div>
      )}
    </div>
  );
}
