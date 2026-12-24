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
  tileColumns,
} from "@/model/cpu-ram";
import type { CardOf, CpuRamLook, CpuRamRow } from "@/model/types";
import { clamp, clsx } from "@/utils";
import { ALERT, LED_TRIM, ONE_LINE, SECONDARY, TRIM } from "./styles";

/** Percent from which numbers and drawings take the page's Alert color. */
const HIGH = 90;
/** From top to bottom. */
const ROWS = ["cpu", "ram"] as const;

/** How processor and memory share the card. Side by side in low cards with tiles. */
const LAYOUTS: Record<CpuRamLook, string> = {
  graph: "flex-col gap-[6cqh]",
  cores:
    "flex-col gap-[max(6px,5cqh)] [@container(height<90px)_and_(width>=150px)]:flex-row [@container(height<90px)_and_(width>=150px)]:gap-[16px]",
  led: "flex-col gap-[max(6px,5cqh)]",
};
/** Size of the numbers. The text and the drawing of their row go by it. */
const SIZES: Record<CpuRamLook, string> = {
  graph: "text-[length:calc(clamp(14px,min(9.5cqw,18cqh),48px)*var(--ts))]",
  cores: "text-[length:calc(clamp(14px,min(8.5cqw,15cqh),30px)*var(--ts))]",
  led: "text-[length:calc(var(--em)*var(--ts))]",
};
/** Memory next to the processor: only as high as its number and one or two rows of blocks, or one line of lights. Never so low that the blocks go beside the number. */
const LOW: Partial<Record<CpuRamLook, string>> = {
  cores:
    "flex-[0_1_max(2.05em,var(--line)+max(18px,14cqh))] [@container(height<90px)_and_(width>=150px)]:flex-1",
  led: "flex-[0_1_calc(var(--line)+var(--below))]",
};
/** Where the drawing goes. */
const DRAWINGS: Record<CpuRamLook, string> = {
  graph: "h-full min-w-0 flex-1",
  cores:
    "min-h-0 flex-1 [@container(height<2em)]:self-stretch [@container(height<2em)_and_(width<6em)]:hidden",
  led: "min-h-0 min-w-0",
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
        const usual = "card-accent";
        const color = percent !== undefined && percent >= HIGH ? ALERT : usual;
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
            )}
          >
            <Meter
              look={look}
              place={place}
              title={titles[id]}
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
                      "min-w-0 tabular-nums [@container(width<10.5em)]:hidden [@container(height<2em)]:hidden",
                      SECONDARY,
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
  /** The name and the number. */
  words: ComponentChildren;
  /** Beside the number, when there is room. */
  note: ComponentChildren;
  /** The drawing. */
  children: ComponentChildren;
}

/** A number with its drawing: beside it or below it. */
function Meter({ look, place, title, words, note, children }: MeterProps) {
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
          : "whitespace-nowrap",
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
                "mr-[0.4em] inline-block",
                SECONDARY,
                SMALL_TEXT,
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
          <span
            class={clsx(
              "ml-[0.2em] text-[length:max(11px,0.6em)] [@container(width<4.6em)]:hidden",
              SECONDARY,
            )}
          >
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
      class="opacity-(--soft) [stroke:var(--text)]"
      d="M0 0H60M0 50H60M0 100H60"
      vector-effect="non-scaling-stroke"
    />
    {lines.map((line, i) => (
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
          value >= HIGH && ALERT,
        )}
        style={{
          backgroundColor: `color-mix(in srgb, currentcolor calc(var(--soft) + (100% - var(--soft)) * ${value / 100}), transparent)`,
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
      <span key={i} class="overflow-hidden bg-current/(--soft)">
        <span
          class="block h-full bg-current"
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
