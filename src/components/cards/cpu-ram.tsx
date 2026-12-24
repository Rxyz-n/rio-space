import type { ComponentChildren } from "preact";
import { Fragment } from "preact";

import { useCpuRam } from "@/hooks/use-cpu-ram";
import { useSize } from "@/hooks/use-size";
import { ROW_NAMES } from "@/model/constants";
import type { Sample } from "@/model/cpu-ram";
import {
  graphLines,
  lastSamples,
  memoryBlocks,
  memoryText,
  ramUsage,
} from "@/model/cpu-ram";
import type { CardOf, CpuRamLook, CpuRamRow } from "@/model/types";
import { clamp, clsx } from "@/utils";
import { ALERT, LED_TRIM, ONE_LINE, SECONDARY, TRIM } from "./styles";

/** Percent from which numbers and drawings take the page's Alert color. */
const HIGH = 90;

/** What the drawing of the processor shows, beside its number. */
const NOTES: Record<CpuRamLook, (threads: number) => string> = {
  graph: () => "last minute",
  cores: (n) => (n ? `${n} thread${n > 1 ? "s" : ""}` : ""),
  led: () => "last minute",
};

/** `tall`: the processor's number, its drawing, then memory. `wide`: the number beside the drawing. `low`: one line for each. */
type Shape = "tall" | "wide" | "low";

/** Sizes in px for a card with room for `w` × `h`. `scale`: the card's Text size, 1 for 100%. */
function measure(
  w: number,
  h: number,
  scale: number,
  gapY: number | null,
  led: boolean,
) {
  /** Width of "100%" for a size of 1. */
  const digits = led ? 3.1 : 2.4;
  const gap = gapY ?? clamp(h * 0.08, 6, 14);
  const wide = w > 3 * h;
  const big =
    scale *
    (wide
      ? clamp(Math.min(w * 0.12, h * 0.43), 20, 64)
      : clamp(Math.min(w * 0.185, h * 0.31), 22, 72));
  const ram = Math.max(14, big * 0.42);
  // With less than this left for the drawing, one line for each reads better.
  const room = h - big - ram - gap * (wide ? 1 : 2) - (wide ? 18 : 12);
  if (room < 0 || w < 100) {
    // Never so large that the two lines cover each other, or a number its name.
    const between = gapY ?? Math.min(gap, h * 0.1);
    const line = Math.min(
      scale * clamp(Math.min(h * 0.42, w * 0.085), 15, 24),
      Math.max(11, Math.min((h - between) / 2, (w - 32) / digits)),
    );
    return {
      shape: "low" as Shape,
      gap: between,
      digits,
      big: line,
      ram: line,
    };
  }
  return { shape: (wide ? "wide" : "tall") as Shape, gap, digits, big, ram };
}

interface Props {
  card: CardOf<"cpu-ram">;
}

/** Processor usage, large with a drawing, and memory usage on a line below. */
export function CpuRam({ card }: Props) {
  const { look } = card.data;
  const { gapY, text } = card.style;
  const { reading, samples, threads } = useCpuRam();
  const { ref, size } = useSize();

  let content: ComponentChildren = null;
  if (size) {
    const { w, h } = size;
    const { shape, gap, digits, big, ram } = measure(
      w,
      h,
      text.size / 100,
      gapY,
      look === "led",
    );
    const usage = {
      cpu: samples.at(-1)?.cpu,
      ram: reading ? ramUsage(reading) : undefined,
    };
    const colorOf = (id: CpuRamRow) =>
      Math.round(usage[id] ?? 0) >= HIGH ? ALERT : "card-accent";
    const number = (id: CpuRamRow, px: number) => (
      <Percent
        value={usage[id]}
        size={px}
        color={colorOf(id)}
        led={look === "led"}
        trim={text.trim}
      />
    );
    const name = (id: CpuRamRow) => (
      <span
        class={clsx(
          "inline-block whitespace-nowrap",
          colorOf(id) === ALERT ? ALERT : SECONDARY,
          text.trim && TRIM,
        )}
      >
        {colorOf(id) === ALERT && shape !== "low" && <Warning />}
        {ROW_NAMES[id]}
      </span>
    );
    // Distance between the lights. Closer than this, they would run together.
    const pitch = clamp(Math.min(w / 30, h / 16), 4.6, 12);
    /** Too narrow for anything between a name and its number. */
    const bars = w >= 110;
    const cpuDrawing = (
      // Tiles and lights color their busy parts on their own.
      <div
        class={clsx(
          "min-h-0 min-w-0 flex-1",
          look === "graph" ? colorOf("cpu") : "card-accent",
        )}
      >
        {look === "graph" && <Graph samples={samples} />}
        {look === "cores" && <Bars values={threads} />}
        {look === "led" && (
          <Lights
            id="cpu"
            samples={samples}
            value={usage.cpu}
            pitch={pitch}
            line={false}
          />
        )}
      </div>
    );
    const ramDrawing = (
      <div
        class={clsx("min-w-0 flex-1", colorOf("ram"))}
        style={{ height: `${look === "led" ? pitch : Math.max(6, ram / 2)}px` }}
      >
        {look === "led" ? (
          <Lights
            id="ram"
            samples={samples}
            value={usage.ram}
            pitch={pitch}
            line
          />
        ) : (
          <Blocks
            used={usage.ram ?? 0}
            count={
              look === "cores" && reading ? memoryBlocks(reading.capacity) : 1
            }
          />
        )}
      </div>
    );
    const titles = {
      cpu: look === "cores" ? "Processor" : "Processor, last minute",
      ram: reading ? `Memory: ${memoryText(reading)}` : "Memory",
    };
    const small = Math.max(shape === "low" ? 11 : 12, big * 0.3, ram * 0.7);
    const gx = "gap-x-[var(--gx,10px)]";
    /** Whether about this many letters fit in `room` px. */
    const fits = (letters: number, room: number) =>
      letters * 0.58 * small < room;

    if (!bars && h > 2.1 * (big + ram))
      // A narrow card with room below the numbers.
      content = (
        <div
          class="flex size-full flex-col"
          style={{ rowGap: `${gap}px`, fontSize: `${small}px` }}
        >
          <div
            class="flex min-h-0 flex-1 flex-col gap-[4px]"
            title={titles.cpu}
          >
            <div class="flex items-center justify-between">
              {name("cpu")}
              {number("cpu", big)}
            </div>
            {cpuDrawing}
          </div>
          <div title={titles.ram}>
            <div class="flex items-center justify-between">
              {name("ram")}
              {number("ram", ram)}
            </div>
            <div class="mt-[4px] flex">{ramDrawing}</div>
          </div>
        </div>
      );
    else if (shape === "low")
      content = (
        <div
          class={clsx(
            "grid size-full grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-2 items-center",
            gx,
          )}
          style={{ rowGap: `${gap}px`, fontSize: `${small}px` }}
        >
          <div class="contents" title={titles.cpu}>
            {name("cpu")}
            <div class="flex h-full max-h-[1.6em] min-w-0">
              {bars && cpuDrawing}
            </div>
            {number("cpu", big)}
          </div>
          <div class="contents" title={titles.ram}>
            {name("ram")}
            <div class="flex min-w-0">{bars && ramDrawing}</div>
            {number("ram", ram)}
          </div>
        </div>
      );
    else {
      const wide = shape === "wide";
      /** Memory in GB, with the drawing on a line of its own. */
      const roomy =
        !wide &&
        h > 140 &&
        // "10.2 / 15.7 GB" between the name and the number.
        fits(14, w - 3.6 * small - digits * ram - 20);
      const note = NOTES[look](threads.length);
      content = (
        <div
          class="flex size-full flex-col"
          style={{ rowGap: `${gap}px`, fontSize: `${small}px` }}
        >
          {wide ? (
            <div
              class="flex min-h-0 flex-1 gap-[var(--gx,16px)]"
              title={titles.cpu}
            >
              {/* As wide as "100%", so the drawing doesn't move. */}
              <div
                class="flex flex-none flex-col items-start justify-between leading-[calc(1.15*var(--lh))]"
                style={{ width: `${big * digits}px` }}
              >
                <div>{name("cpu")}</div>
                {number("cpu", big)}
              </div>
              {cpuDrawing}
            </div>
          ) : (
            <div
              class="flex min-h-0 flex-1 flex-col"
              style={{ rowGap: `${gap}px` }}
              title={titles.cpu}
            >
              <div class={clsx("flex items-end justify-between", gx)}>
                {number("cpu", big)}
                <div class="min-w-0 text-right leading-[calc(1.35*var(--lh))]">
                  {name("cpu")}
                  {fits(note.length, w - digits * big - 10) && (
                    <div class={clsx(SECONDARY, ONE_LINE)}>{note}</div>
                  )}
                </div>
              </div>
              {cpuDrawing}
            </div>
          )}
          <div class="flex-none" title={titles.ram}>
            <div class={clsx("flex items-center justify-between", gx)}>
              {name("ram")}
              {roomy ? (
                <span
                  class={clsx("min-w-0 flex-1 text-left", SECONDARY, ONE_LINE)}
                >
                  {reading && memoryText(reading)}
                </span>
              ) : (
                bars && ramDrawing
              )}
              {number("ram", ram)}
            </div>
            {roomy && <div class="mt-[0.5em] flex">{ramDrawing}</div>}
          </div>
        </div>
      );
    }
  }
  return (
    <div ref={ref} class="size-full" style={{ "--text": text.color }}>
      {content}
    </div>
  );
}

interface PercentProps {
  /** undefined until it is known. */
  value: number | undefined;
  /** Px. */
  size: number;
  color: string;
  led: boolean;
  trim: boolean;
}

const Percent = ({ value, size, color, led, trim }: PercentProps) => (
  <div
    class={clsx(
      "flex-none text-right leading-[var(--lh)] whitespace-nowrap tabular-nums",
      color,
      trim && TRIM,
      // These digits stand on the line and fill it to the top.
      led && (trim ? LED_TRIM : "relative top-[0.12em]"),
    )}
    style={{ fontSize: `${size}px` }}
  >
    {value === undefined ? (
      "–"
    ) : (
      <>
        <span
          class={clsx(
            led && "relative inline-block font-led leading-none font-normal",
            led && !trim && "top-[0.085em]",
          )}
        >
          {Math.round(value)}
        </span>
        <span
          class={clsx(
            "ml-[0.08em] text-[length:max(9px,0.55em)]",
            led && SECONDARY,
          )}
        >
          %
        </span>
      </>
    )}
  </div>
);

/** Beside a name, so that a high number doesn't show by its color only. */
const Warning = () => (
  <svg
    class="mr-[0.3em] inline-block size-[1em] align-[-0.12em]"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M8 2l7 12H1ZM8 6.5v3.4M8 12h0" />
  </svg>
);

interface GraphProps {
  samples: Sample[];
}

/** The last minute as a line, with gaps where nothing was measured, and a dot for now. */
function Graph({ samples }: GraphProps) {
  const now = samples.at(-1);
  return (
    // Room for half of the dot.
    <div class="relative h-full pr-[4px]">
      <div class="relative size-full">
        {/* Out of the flow, so it never keeps its box from shrinking. */}
        <svg
          aria-hidden="true"
          // Only cut at the left, where the oldest samples leave.
          class="absolute inset-0 size-full overflow-visible [clip-path:inset(-4px_-4px_-4px_0)]"
          viewBox="0 0 60 100"
          preserveAspectRatio="none"
          fill="none"
          stroke="currentColor"
          stroke-linejoin="round"
        >
          <g class="opacity-(--soft) [stroke:var(--text)]">
            <path
              d="M0 50H60"
              stroke-dasharray="2 4"
              vector-effect="non-scaling-stroke"
            />
            <path d="M0 100H60" vector-effect="non-scaling-stroke" />
          </g>
          {graphLines(samples, "cpu").map((line, i) => (
            <Fragment key={i}>
              <polygon
                class="opacity-(--soft)"
                points={`${line[0][0]},100 ${line.join(" ")} ${line.at(-1)![0]},100`}
                fill="currentColor"
                stroke="none"
              />
              <polyline
                points={line.join(" ")}
                stroke-width="2"
                vector-effect="non-scaling-stroke"
              />
            </Fragment>
          ))}
        </svg>
        {now && (
          <span
            class="absolute left-full size-[7px] -translate-1/2 rounded-full bg-current shadow-[0_0_0_3.5px_color-mix(in_srgb,currentcolor_var(--hover),transparent)]"
            style={{ top: `${100 - now.cpu}%` }}
          />
        )}
      </div>
    </div>
  );
}

interface BarsProps {
  /** Percent of each thread. */
  values: number[];
}

/** A bar for each thread of the processor, fuller when it is busier. */
const Bars = ({ values }: BarsProps) => (
  <div
    class="flex size-full"
    style={{ gap: `min(5px, ${25 / values.length}%)` }}
    aria-hidden="true"
  >
    {values.map((value, i) => (
      <span
        key={i}
        class={clsx(
          "min-w-0 flex-1 overflow-hidden rounded-[5px] bg-current/(--soft)",
          value >= HIGH && ALERT,
        )}
      >
        <span
          class="block size-full rounded-[inherit] bg-current transition-transform duration-500 motion-reduce:transition-none"
          style={{ transform: `translateY(${100 - value}%)` }}
        />
      </span>
    ))}
  </div>
);

interface BlocksProps {
  /** Percent. */
  used: number;
  count: number;
}

/** Memory as blocks that fill up one after the other, or as one bar. */
const Blocks = ({ used, count }: BlocksProps) => (
  <div
    class="flex size-full"
    style={{ gap: `min(3px, ${25 / count}%)` }}
    aria-hidden="true"
  >
    {Array.from({ length: count }, (_, i) => (
      <span
        key={i}
        class={clsx(
          "min-w-0 flex-1 overflow-hidden bg-current/(--soft)",
          count > 1 ? "rounded-[2px]" : "rounded-full",
        )}
      >
        <span
          class="block h-full rounded-[inherit] bg-current"
          style={{
            width: `${clamp((used * count) / 100 - i, 0, 1) * 100}%`,
          }}
        />
      </span>
    ))}
  </div>
);

interface LightsProps {
  id: CpuRamRow;
  samples: Sample[];
  /** Percent. */
  value: number | undefined;
  /** Distance between two lights, px. */
  pitch: number;
  /** One line showing `value`, instead of a panel showing the last minute. */
  line: boolean;
}

/** Lights in rows and columns. Each is a dash without length on a line from the bottom up, made round by its ends. */
function Lights({ id, samples, value, pitch, line }: LightsProps) {
  const { ref, size } = useSize();
  const fit = size ? Math.floor(size.w / pitch) : 0;
  // Too few to tell anything.
  const cols = fit < 4 ? 0 : fit;
  const rows = line ? 1 : size ? Math.floor(size.h / pitch) : 0;
  // Every sample takes the same number of columns, so that the picture only ever moves sideways.
  const wide = Math.ceil(cols / 30);
  const shown = lastSamples(samples, id, Math.ceil(cols / wide) || 0);
  /** The sample that column `i` shows. */
  const sampleAt = (i: number) =>
    shown[shown.length - Math.ceil((cols - i) / wide)];
  const columns = Array.from({ length: cols }, (_, i) => {
    if (line) return (i + 0.5) / cols < (value ?? 0) / 100 ? 1 : 0;
    const v = sampleAt(i);
    return v === undefined ? 0 : Math.max(1, Math.round((v / 100) * rows));
  });
  const hot = columns.map((_, i) => !line && (sampleAt(i) ?? 0) >= HIGH);
  /** A line through the lights of each column that `lit` gives a number of. */
  const path = (lit: (i: number) => number) =>
    columns
      .map((_, i) => {
        const n = lit(i);
        if (!size || !n) return "";
        const x = ((i + 0.5) * size.w) / cols;
        const bottom = line ? size.h / 2 : size.h - pitch / 2;
        // A little longer, so that the last light isn't lost to rounding.
        return `M${x.toFixed(1)} ${bottom}v${-(n - 1 + 0.1) * pitch}`;
      })
      .join("");
  return (
    <div ref={ref} class="relative size-full">
      {/* Out of the flow, so it never keeps its box from shrinking. */}
      <svg
        aria-hidden="true"
        class="absolute top-0 left-0 overflow-visible"
        width={size?.w ?? 0}
        height={size?.h ?? 0}
        fill="none"
        stroke="currentColor"
        stroke-width={pitch * 0.72}
        stroke-linecap="round"
        stroke-dasharray={`0 ${pitch}`}
      >
        <path
          class="opacity-(--soft) [stroke:var(--text)]"
          d={path(() => rows)}
        />
        <path d={path((i) => (hot[i] ? 0 : columns[i]))} />
        <path class={ALERT} d={path((i) => (hot[i] ? columns[i] : 0))} />
      </svg>
    </div>
  );
}
