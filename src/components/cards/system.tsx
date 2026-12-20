import { useSystem } from "@/hooks/use-system";
import { graphPoints, memoryText, ramUsage } from "@/model/system";
import { clsx } from "@/utils";

/** Percent from which the number and the graph turn red. */
const HIGH = 90;
/** Colors of a number and its graph: the card's accent color, or blue until one is chosen. Blue and red are mixed with the text color to stay readable on light and dark cards. */
const ACCENT =
  "text-[color:var(--card-accent,color-mix(in_oklab,var(--color-accent)_var(--tint),currentcolor))]";
const RED = "text-[color-mix(in_oklab,#ff5a52_var(--tint),currentcolor)]";

/** Processor and memory usage over the last minute. */
export function System() {
  const { reading, samples } = useSystem();
  return (
    // --n: size of the numbers.
    <div class="flex size-full flex-col gap-[6cqh] leading-[calc(1.15*var(--lh))] [--n:calc(clamp(14px,min(9.5cqw,18cqh),48px)*var(--ts))]">
      <Meter
        name="CPU"
        title="Processor, last minute"
        value={samples.at(-1)?.cpu}
        points={graphPoints(samples, "cpu")}
      />
      <Meter
        name="RAM"
        title={reading ? `Memory: ${memoryText(reading)}` : "Memory"}
        value={reading ? ramUsage(reading) : undefined}
        points={graphPoints(samples, "ram")}
      />
    </div>
  );
}

interface MeterProps {
  name: string;
  title: string;
  /** Percent; undefined until it is known. */
  value: number | undefined;
  points: (readonly [x: number, y: number])[];
}

function Meter({ name, title, value, points }: MeterProps) {
  const percent = value === undefined ? undefined : Math.round(value);
  const color = percent !== undefined && percent >= HIGH ? RED : ACCENT;
  const line = points.map((p) => p.join()).join(" ");
  return (
    <div class="flex min-h-0 flex-1 items-center gap-[4cqw]" title={title}>
      {/* Wide enough for "100%", so the graph doesn't move. */}
      <div class="w-[calc(2.7*var(--n))] flex-none text-start">
        <div class="text-[length:max(11px,0.58*var(--n))]">{name}</div>
        <div
          class={clsx(
            "text-[length:var(--n)] whitespace-nowrap tabular-nums",
            color,
          )}
        >
          {percent === undefined ? "–" : `${percent}%`}
        </div>
      </div>
      <svg
        class="h-full min-w-0 flex-1"
        viewBox="0 -3 60 106"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          class="opacity-15"
          d="M0 0H60M0 50H60M0 100H60"
          vector-effect="non-scaling-stroke"
        />
        {points.length > 1 && (
          <g class={color}>
            <polygon
              class="opacity-20"
              points={`${points[0][0]},100 ${line} 60,100`}
              fill="currentColor"
              stroke="none"
            />
            <polyline
              points={line}
              stroke="currentColor"
              stroke-width="2"
              vector-effect="non-scaling-stroke"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
