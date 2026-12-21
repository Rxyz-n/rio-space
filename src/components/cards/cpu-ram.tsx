import type { ComponentChildren } from "preact";
import { Fragment } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";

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
  tileColumns,
} from "@/model/cpu-ram";
import type { Align, CardOf, CpuRamLook, CpuRamRow } from "@/model/types";
import { clamp, clsx } from "@/utils";
import { FLEX } from "@/utils/style";
import { ACCENT_OR_BLUE, LED_TRIM, ONE_LINE, TRIM } from "./styles";

/** Percent from which numbers and drawings turn red. */
const HIGH = 90;
/** From top to bottom, or from left to right in the "hardware" look. */
const ROWS = ["cpu", "ram"] as const;
/** Mixed with the card's text color, also inside a drawing of another color. */
const HOT = "text-[color-mix(in_oklab,#ff5a52_var(--tint),var(--text))]";

/** How processor and memory share the card. Side by side in the "hardware" look, and in low cards with tiles. */
const LAYOUTS: Record<CpuRamLook, string> = {
  graph: "flex-col gap-[6cqh]",
  cores:
    "flex-col gap-[max(6px,5cqh)] [@container(height<90px)_and_(width>=150px)]:flex-row [@container(height<90px)_and_(width>=150px)]:gap-[16px]",
  led: "flex-col gap-[max(6px,5cqh)]",
  hardware: "gap-[max(8px,7cqw)]",
};
/** Size of the numbers. The text and the drawing of their row go by it. */
const SIZES: Record<CpuRamLook, string> = {
  graph: "text-[length:calc(clamp(14px,min(9.5cqw,18cqh),48px)*var(--ts))]",
  cores: "text-[length:calc(clamp(14px,min(8.5cqw,15cqh),30px)*var(--ts))]",
  led: "text-[length:calc(var(--em)*var(--ts))]",
  hardware: "text-[length:calc(clamp(14px,min(8.5cqw,15cqh),32px)*var(--ts))]",
};
/** Memory next to the processor: only as high as its number and one or two rows of blocks, or one line of lights. Never so low that the blocks go beside the number. */
const LOW: Partial<Record<CpuRamLook, string>> = {
  cores:
    "flex-[0_1_max(2.05em,var(--line)+max(18px,14cqh))] [@container(height<90px)_and_(width>=150px)]:flex-1",
  led: "flex-[0_1_calc(var(--line)+var(--below))]",
};
/** Where the drawing goes. In the "hardware" look, as large as it fits above or beside the number. Set --ratio: its width for a height of 1. */
const DRAWINGS: Record<CpuRamLook, string> = {
  graph: "h-full min-w-0 flex-1",
  cores:
    "min-h-0 flex-1 [@container(height<2em)]:self-stretch [@container(height<2em)_and_(width<6em)]:hidden",
  led: "min-h-0 min-w-0",
  hardware:
    "relative aspect-(--ratio) w-[max(0px,min(var(--room),var(--tall)*var(--ratio)))] flex-none",
};
/** Line height of the text. */
const LINE = 1.15;
/** Size of the names and what is beside the numbers. */
const SMALL_TEXT = "text-[length:max(11px,0.6em)]";

/** Where the lights go: next to their number, or under it. */
type Place = "beside" | "below";

interface Props {
  card: CardOf<"cpu-ram">;
}

/** Processor and memory usage. */
export function CpuRam({ card }: Props) {
  const { look } = card.data;
  const { gapX, gapY, text } = card.style;
  const { reading, samples, threads } = useCpuRam();
  const { ref, size } = useSize();
  const line = (LINE * text.lineHeight) / 100;

  // Distance between the lights: the same on both rows. Closer than this, they would run together.
  const pitch = size && clamp(Math.min(size.w / 30, size.h / 16), 4.6, 12);
  const em = size && clamp(Math.min(size.w / 10, size.h / 5), 15, 40);
  /** Height of the card from which the lights go below the numbers: with three rows or more for the processor. */
  const tall = () => {
    if (!pitch || !em) return Infinity;
    const px = (em * text.size) / 100;
    const words = line * Math.max(11, px) + 0.35 * px;
    const gap = pitch + (gapY ?? Math.max(6, size.h / 20));
    return 2 * words + 3 * pitch + gap;
  };
  // The same on both rows.
  const place: Place = size && size.h >= tall() ? "below" : "beside";

  const usage = {
    cpu: samples.at(-1)?.cpu,
    ram: reading ? ramUsage(reading) : undefined,
  };
  /** Digits of the longest number, to give both the same room. */
  const digits = Math.max(
    2,
    ...ROWS.map((id) => `${Math.round(usage[id] ?? 0)}`.length),
  );
  const titles = {
    cpu:
      look === "graph" || look === "led"
        ? "Processor, last minute"
        : "Processor",
    ram: reading ? `Memory: ${memoryText(reading)}` : "Memory",
  };
  const notes = {
    cpu:
      threads.length > 0 &&
      `${threads.length} thread${threads.length > 1 ? "s" : ""}`,
    ram: reading && memoryText(reading),
  };
  /** `low`: one line of lights instead of a panel. */
  const drawing = (id: CpuRamRow, low: boolean) => {
    const value = usage[id];
    switch (look) {
      case "graph":
        return <Graph lines={graphLines(samples, id)} />;
      case "cores":
        return id === "cpu" ? (
          <Tiles values={threads} />
        ) : (
          reading && (
            <Blocks used={usage.ram!} count={memoryBlocks(reading.capacity)} />
          )
        );
      case "led":
        return (
          pitch && (
            <Lights
              id={id}
              samples={samples}
              value={value}
              pitch={pitch}
              line={low}
            />
          )
        );
      case "hardware":
        return id === "cpu" ? (
          <Fan value={value} />
        ) : (
          <Sticks value={value} align={text.align} />
        );
    }
  };

  return (
    <div
      ref={ref}
      class={clsx("flex size-full", LAYOUTS[look])}
      style={{
        "--text": text.color,
        "--em": em ? `${em}px` : undefined,
        "--below":
          pitch && place === "below" ? `calc(0.35em + ${pitch}px)` : "0px",
        // Height of the words of a row.
        "--line": `calc(${line} * max(11px, 1em))`,
        columnGap: gapX === null ? undefined : `${gapX}px`,
        rowGap: gapY === null ? undefined : `${gapY}px`,
      }}
    >
      {ROWS.map((id) => {
        const value = usage[id];
        const percent = value === undefined ? undefined : Math.round(value);
        const low = id === "ram" && LOW[look];
        const usual = (id === "cpu" || look === "graph") && ACCENT_OR_BLUE;
        const color = percent !== undefined && percent >= HIGH ? HOT : usual;
        // These have a color for each tile or moment.
        const varied =
          (look === "cores" && id === "cpu") || (look === "led" && !low);
        const oneLine = look === "led" && !!low;
        return (
          <div
            key={id}
            class={clsx(
              "min-w-0 [container-type:size]",
              // At least the words, so the rows never cover each other.
              LOW[look] ? "min-h-(--line)" : "min-h-0",
              SIZES[look],
              low || "flex-1",
              look === "hardware" &&
                "flex flex-col [justify-content:var(--ay)]",
            )}
          >
            <Meter
              look={look}
              place={place}
              title={titles[id]}
              align={text.align}
              words={
                <Words
                  name={ROW_NAMES[id]}
                  percent={percent}
                  color={color}
                  look={look}
                  trim={text.trim}
                  digits={place === "beside" ? digits : undefined}
                />
              }
              note={
                look === "cores" &&
                notes[id] && (
                  <div
                    class={clsx(
                      // Cut short with "…" when larger text leaves it too little room.
                      "min-w-0 tabular-nums opacity-70 [@container(width<10.5em)]:hidden [@container(height<2em)]:hidden",
                      ONE_LINE,
                      SMALL_TEXT,
                    )}
                  >
                    {notes[id]}
                  </div>
                )
              }
            >
              <div
                class={clsx(
                  DRAWINGS[look],
                  varied ? usual : color,
                  look === "led" &&
                    (place === "beside"
                      ? "flex-1 self-stretch"
                      : oneLine
                        ? "w-full flex-none"
                        : "w-full flex-1"),
                  look === "hardware" &&
                    (id === "cpu"
                      ? "[--ratio:1]"
                      : // As tall as the fan beside it.
                        "[--ratio:1] [@container(aspect-ratio>1.5)]:[--ratio:1.35]"),
                )}
                style={
                  oneLine && place === "below"
                    ? { height: `${pitch}px` }
                    : undefined
                }
              >
                {drawing(id, oneLine)}
              </div>
            </Meter>
          </div>
        );
      })}
    </div>
  );
}

interface MeterProps {
  look: CpuRamLook;
  /** Only for the LED look. */
  place: Place;
  title: string;
  align: Align;
  /** The name and the number. */
  words: ComponentChildren;
  /** Beside the number, when there is room. */
  note: ComponentChildren;
  /** The drawing. */
  children: ComponentChildren;
}

/** A number with its drawing: beside it, below it, or above it in the "hardware" look. */
function Meter({
  look,
  place,
  title,
  align,
  words,
  note,
  children,
}: MeterProps) {
  if (look === "graph")
    return (
      <div
        class="flex size-full items-center gap-[var(--gx,4cqw)]"
        title={title}
      >
        {words}
        {children}
      </div>
    );
  if (look === "hardware")
    return (
      <div
        class="flex w-full flex-col gap-(--up) [--up:var(--gy,0.4em)] [--room:100cqw] [--tall:calc(100cqh-var(--line)-var(--up))] [@container(aspect-ratio>1.5)]:flex-row [@container(aspect-ratio>1.5)]:items-center! [@container(aspect-ratio>1.5)]:[justify-content:var(--side)] [@container(aspect-ratio>1.5)]:gap-[0.7em] [@container(aspect-ratio>1.5)]:[--room:calc(100cqw-5.5em)] [@container(aspect-ratio>1.5)]:[--tall:100cqh] [@container(width<4.6em)]:[--tall:calc(100cqh-2*var(--line)-var(--up))]"
        style={{ alignItems: FLEX[align], "--side": FLEX[align] }}
        title={title}
      >
        {children}
        {words}
      </div>
    );
  return (
    <div
      class={clsx(
        "flex size-full gap-[0.35em]",
        look === "led"
          ? place === "beside"
            ? "items-center gap-[var(--gx,0.6em)]"
            : "flex-col"
          : "flex-col [@container(height<2em)]:flex-row [@container(height<2em)]:items-center [@container(height<2em)]:gap-[0.6em]",
      )}
      title={title}
    >
      <div
        class={clsx(
          "flex items-baseline gap-[0.5em]",
          look === "led"
            ? "flex-none"
            : "w-full [@container(height<2em)]:w-auto",
        )}
      >
        <div class="flex-[1_0_auto]">{words}</div>
        {note}
      </div>
      {children}
    </div>
  );
}

interface WordsProps {
  name: string;
  /** undefined until it is known. */
  percent: number | undefined;
  color: string | false;
  look: CpuRamLook;
  trim: boolean;
  /** With lights beside it: takes the room of this many digits, so the lights of both rows start at the same place. */
  digits: number | undefined;
}

/** The name and the number, on one line; in graphs one above the other. */
function Words({ name, percent, color, look, trim, digits }: WordsProps) {
  const led = look === "led";
  const graph = look === "graph";
  return (
    <div
      class={clsx(
        "flex-none leading-[calc(1.15*var(--lh))] tabular-nums",
        trim && TRIM,
        graph
          ? // Wide enough for "100%", so the graph doesn't move. In low cards everything is on one line.
            "w-[2.7em] [@container(height<2.05em)]:w-auto [@container(height<2.05em)]:whitespace-nowrap"
          : look !== "hardware" && "whitespace-nowrap",
        // These digits stand on the line and fill it to the top: this puts them in its middle.
        led && (trim ? LED_TRIM : "relative top-[0.085em]"),
      )}
      style={{
        paddingRight:
          led && digits !== undefined && percent !== undefined
            ? `${(digits - `${percent}`.length) * 0.82}em`
            : undefined,
      }}
    >
      <div
        class={
          graph
            ? "text-[length:max(11px,0.58em)] [@container(height<2.05em)]:inline-block [@container(height<2.05em)]:w-[2.6em]"
            : clsx(
                "mr-[0.4em] inline-block opacity-70",
                SMALL_TEXT,
                // Above the number where there is no room beside it, also when this one would just fit.
                look === "hardware" && "[@container(width<4.6em)]:block",
                // "RAM" is a little wider than "CPU".
                led && digits !== undefined && "min-w-[2.3em]",
              )
        }
      >
        {name}
      </div>
      <div
        class={clsx(
          "inline-block whitespace-nowrap",
          graph && "[@container(height<2.05em)]:w-[2.6em]",
        )}
      >
        <span
          class={clsx(
            color,
            led && "inline-block font-led leading-none font-normal",
          )}
        >
          {percent === undefined ? "–" : led ? percent : `${percent}%`}
        </span>
        {led && percent !== undefined && (
          <span class="ml-[0.2em] text-[length:max(11px,0.6em)] opacity-70 [@container(width<4.6em)]:hidden">
            %
          </span>
        )}
      </div>
    </div>
  );
}

interface GraphProps {
  lines: ReturnType<typeof graphLines>;
}

/** The last minute as a line, with gaps where nothing was measured. */
const Graph = ({ lines }: GraphProps) => (
  <svg
    class="block size-full"
    viewBox="0 -3 60 106"
    preserveAspectRatio="none"
    fill="none"
    stroke="currentColor"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path
      class="opacity-15 [stroke:var(--text)]"
      d="M0 0H60M0 50H60M0 100H60"
      vector-effect="non-scaling-stroke"
    />
    {lines.map((line, i) => (
      <Fragment key={i}>
        <polygon
          class="opacity-20"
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
);

const GRID =
  "grid size-full auto-rows-fr gap-[clamp(2px,1.6cqw,5px)] *:rounded-[min(4px,1.6cqw)]";

interface TilesProps {
  values: number[];
}

/** A tile for each thread of the processor, brighter when it is busier. */
const Tiles = ({ values }: TilesProps) => (
  <div
    class={GRID}
    style={{
      gridTemplateColumns: `repeat(${tileColumns(values.length)}, 1fr)`,
    }}
    aria-hidden="true"
  >
    {values.map((value, i) => (
      <span
        key={i}
        class={clsx(
          "transition-[background-color] duration-500 motion-reduce:transition-none",
          value >= HIGH && HOT,
        )}
        style={{
          backgroundColor: `color-mix(in srgb, currentcolor ${Math.round(14 + 0.86 * value)}%, transparent)`,
        }}
      />
    ))}
  </div>
);

interface BlocksProps {
  /** Percent. */
  used: number;
  count: number;
}

/** Memory as blocks that fill up one after the other. */
const Blocks = ({ used, count }: BlocksProps) => (
  <div
    class={GRID}
    style={{
      gridTemplateColumns: `repeat(${Math.ceil(count / Math.ceil(count / 16))}, 1fr)`,
    }}
    aria-hidden="true"
  >
    {Array.from({ length: count }, (_, i) => (
      <span key={i} class="overflow-hidden bg-current/16">
        <span
          class="block h-full bg-current/80"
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
  const columns = Array.from({ length: cols }, (_, i) => {
    if (line) return (i + 0.5) / cols < (value ?? 0) / 100 ? 1 : 0;
    const v = shown[shown.length - Math.ceil((cols - i) / wide)];
    return v === undefined ? 0 : Math.max(1, Math.round((v / 100) * rows));
  });
  const hot = columns.map(
    (_, i) =>
      !line &&
      (shown[shown.length - Math.ceil((cols - i) / wide)] ?? 0) >= HIGH,
  );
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
        <path class="opacity-12 [stroke:var(--text)]" d={path(() => rows)} />
        <path d={path((i) => (hot[i] ? 0 : columns[i]))} />
        <path class={HOT} d={path((i) => (hot[i] ? columns[i] : 0))} />
      </svg>
    </div>
  );
}

const BLADES = Array.from({ length: 7 }, (_, i) => i);

/** Turns per second: slow when idle, and about two when the processor is fully used. */
const speed = (value: number | undefined) =>
  value === undefined ? 0 : 0.25 + 1.9 * (value / 100) ** 2;

interface PictureProps {
  /** Percent. */
  value: number | undefined;
}

/** A fan that turns faster the busier the processor is. */
function Fan({ value }: PictureProps) {
  const blades = useRef<SVGSVGElement>(null);
  const rate = useRef(0);
  // Changes the speed of the CSS animation, one turn a second, instead of its duration: that would make it jump.
  useLayoutEffect(() => {
    const target = speed(value);
    const step = () => {
      const left = target - rate.current;
      rate.current = Math.abs(left) < 0.01 ? target : rate.current + left * 0.2;
      // None with reduced motion.
      for (const turning of blades.current!.getAnimations())
        turning.updatePlaybackRate(rate.current);
      if (rate.current === target) clearInterval(timer);
    };
    const timer = setInterval(step, 100);
    step();
    return () => clearInterval(timer);
  }, [value]);
  return (
    <>
      <svg
        aria-hidden="true"
        class="block size-full"
        viewBox="0 0 100 100"
        fill="currentColor"
      >
        <g class="[color:var(--text)]">
          <rect
            x="1.5"
            y="1.5"
            width="97"
            height="97"
            rx="15"
            fill-opacity="0.07"
            stroke="currentColor"
            stroke-opacity="0.35"
            stroke-width="2"
          />
          <circle cx="50" cy="50" r="44.5" fill-opacity="0.07" />
          <path
            class="opacity-45"
            d="M11 11h0M89 11h0M11 89h0M89 89h0"
            stroke="currentColor"
            stroke-width="6.4"
            stroke-linecap="round"
          />
        </g>
        <circle
          cx="50"
          cy="50"
          r="44.5"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
        />
      </svg>
      {/* An element of its own, which the graphics card can turn without drawing it again. */}
      <svg
        ref={blades}
        aria-hidden="true"
        class="absolute inset-0 size-full animate-spin motion-reduce:animate-none"
        viewBox="0 0 100 100"
        fill="currentColor"
      >
        {BLADES.map((i) => (
          <path
            key={i}
            class="opacity-70"
            transform={`rotate(${(i * 360) / BLADES.length} 50 50)`}
            d="M47 40C43 27 46 15 57 9C68 10 74 15 76 20C66 22 58 29 56 41Z"
          />
        ))}
        <circle cx="50" cy="50" r="12" />
      </svg>
    </>
  );
}

const CHIPS = 8;
const PLACES = { start: "xMin", center: "xMid", end: "xMax" } as const;

interface SticksProps extends PictureProps {
  align: Align;
}

/** Two memory sticks whose chips light up as the memory fills. */
const Sticks = ({ value = 0, align }: SticksProps) => (
  <svg
    aria-hidden="true"
    class="block size-full"
    viewBox="0 0 130 96"
    preserveAspectRatio={`${PLACES[align]}YMid`}
    fill="currentColor"
  >
    {[0, 1].map((stick) => (
      <g key={stick} transform={`translate(0 ${stick * 52})`}>
        <path
          class="[color:var(--text)]"
          d="M2 2H128V17a4 4 0 0 0 0 8V42H70V38H64V42H2V25a4 4 0 0 0 0-8Z"
          fill-opacity="0.09"
          stroke="currentColor"
          stroke-opacity="0.4"
          stroke-width="1.5"
        />
        {/* The contacts. */}
        <path
          class="opacity-40 [color:var(--text)]"
          d="M6 37H62M72 37H126"
          stroke="currentColor"
          stroke-width="6"
          stroke-dasharray="3"
        />
        {Array.from({ length: CHIPS }, (_, i) => {
          const full = clamp(
            (value / 100) * 2 * CHIPS - stick * CHIPS - i,
            0,
            1,
          );
          const x = 9 + i * 14.2;
          return (
            <g key={i}>
              <rect
                class="opacity-16"
                x={x}
                y="8"
                width="11.6"
                height="21"
                rx="2"
              />
              {full > 0 && (
                <rect
                  class="opacity-85"
                  x={x}
                  y={8 + 21 * (1 - full)}
                  width="11.6"
                  height={21 * full}
                  rx="2"
                />
              )}
            </g>
          );
        })}
      </g>
    ))}
  </svg>
);
