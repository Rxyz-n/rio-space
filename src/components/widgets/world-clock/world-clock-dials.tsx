import { ScrollList } from "@/components/shared/list-parts";
import { ONE_LINE, SECONDARY } from "@/components/shared/styles";
import { useSize } from "@/hooks/use-size";
import { clsx } from "@/utils";
import type { CityTime } from "./model";
import { cityTime, dialsLayout } from "./model";
import type { LookProps } from "./world-clock-parts";
import { bold, DayIcon, offsetHere } from "./world-clock-parts";

/** Between the dials while the gap is automatic, px. */
const GAP = 10;

/** A clock with hands for each city, its face fuller by day. */
export function WorldClockDials({ cities, now, style }: LookProps) {
  const { ref, size } = useSize();
  const { gapX, gapY, text } = style;
  const scale = text.size / 100;
  const [x, y] = [gapX ?? GAP, gapY ?? GAP];
  const layout =
    size &&
    dialsLayout(
      cities.length,
      size.w,
      size.h,
      x,
      y,
      scale * (text.lineHeight / 100),
    );
  const column = layout ? (size.w + x) / layout.cols - x : 0;
  return (
    <div ref={ref} class="min-h-0 flex-1">
      {layout && (
        <ScrollList
          class="grid h-full [align-content:safe_var(--ay)]"
          style={{
            gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
            gap: `${y}px ${x}px`,
          }}
        >
          {cities.map((city) => {
            const there = cityTime(city, now, offsetHere(now));
            return (
              <li key={city.id} class="min-w-0 text-center">
                <Dial
                  time={there}
                  seconds={new Date(now).getSeconds()}
                  side={layout.dial}
                />
                <div
                  class={clsx(
                    ONE_LINE,
                    "text-[0.87em]",
                    layout.three ? "mt-[0.6em]" : "mt-[0.3em]",
                  )}
                  style={{ fontWeight: Math.max(600, text.weight) }}
                  title={city.name}
                >
                  {city.name}
                </div>
                <div
                  class="card-accent text-[1.13em] leading-[calc(1.2*var(--lh))] tabular-nums"
                  style={bold(text)}
                >
                  {there.time}
                </div>
                {layout.three && (
                  <div
                    class={clsx(
                      "flex items-center justify-center gap-[0.3em] text-[0.8em]",
                      SECONDARY,
                    )}
                  >
                    <DayIcon isDay={there.isDay} />
                    <span class={clsx(ONE_LINE, "min-w-0")}>
                      {there.ahead}
                      {there.weekday &&
                        column >= 96 * scale &&
                        ` · ${there.weekday}`}
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ScrollList>
      )}
    </div>
  );
}

const TWELVE = Array.from({ length: 12 }, (_, i) => i);

interface DialProps {
  time: CityTime;
  seconds: number;
  /** px. */
  side: number;
}

const Dial = ({ time, seconds, side }: DialProps) => {
  const { hours, minutes, isDay } = time;
  return (
    <svg
      class="mx-auto block"
      width={side}
      height={side}
      viewBox="-50 -50 100 100"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle
        r="50"
        stroke="none"
        class={
          isDay
            ? "fill-(--card-accent)/(--hover)"
            : "fill-(--card-accent)/(--faint)"
        }
      />
      {TWELVE.map((i) => (
        <line
          key={i}
          class="stroke-current/(--edge)"
          y1={-44}
          y2={i % 3 ? -41.5 : -38}
          stroke-width={i % 3 ? 1.6 : 2.4}
          transform={`rotate(${i * 30})`}
        />
      ))}
      <line
        y2={-20}
        stroke-width="4"
        transform={`rotate(${(hours % 12) * 30 + minutes / 2})`}
      />
      <line y2={-32} stroke-width="2.6" transform={`rotate(${minutes * 6})`} />
      <g class="card-accent" transform={`rotate(${seconds * 6})`}>
        <line y1={9} y2={-36} stroke-width="1.2" />
        <circle r="2.6" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
};
