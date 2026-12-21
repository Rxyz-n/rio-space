import { clamp } from "@/utils";

/** Processor times, counting up from when the computer started. */
export interface Load {
  idle: number;
  total: number;
}

/** What the computer reports. Its own times are for all threads together. */
export interface Reading extends Load {
  /** One for each thread of the processor. */
  threads: Load[];
  /** Bytes. */
  free: number;
  capacity: number;
}

/** How busy the computer was at one moment. */
export interface Sample {
  /** Timestamp, ms. */
  at: number;
  /** Percent. */
  cpu: number;
  ram: number;
}

/** Time the graphs cover, ms. */
export const SPAN = 60_000;
/** Time between two samples, ms. */
export const PERIOD = 2000;

/** Percent of the processor used between two readings; null if no time passed. */
export const cpuUsage = (from: Load, to: Load) =>
  to.total > from.total
    ? clamp(
        100 - (100 * (to.idle - from.idle)) / (to.total - from.total),
        0,
        100,
      )
    : null;

export const ramUsage = ({ free, capacity }: Reading) =>
  100 - (100 * free) / capacity;

/** Adds a sample and drops the ones that left the graph. Keeps a little more than the graph shows, so its line starts at the edge. */
export const addSample = (samples: Sample[], sample: Sample) => [
  ...samples.filter((s) => sample.at - s.at < SPAN + 3000),
  sample,
];

type Point = readonly [x: number, y: number];

/** Lines of a graph 60 wide and 100 high, the newest sample at its right edge. A new line starts after a time when nothing was measured, as in lastSamples. */
export function graphLines(samples: Sample[], key: "cpu" | "ram") {
  const end = samples.at(-1)?.at ?? 0;
  const lines: Point[][] = [];
  let last = -Infinity;
  for (const s of samples) {
    if (s.at - last > 3.5 * PERIOD) lines.push([]);
    lines.at(-1)!.push([60 - (60 * (end - s.at)) / SPAN, 100 - s[key]]);
    last = s.at;
  }
  return lines;
}

/** The last `count` samples, oldest first; undefined where none was taken. One that came late, as on a busy computer, also stands for the moment or two before it. */
export function lastSamples(
  samples: Sample[],
  key: "cpu" | "ram",
  count: number,
) {
  const end = samples.at(-1)?.at ?? 0;
  const values = Array<number | undefined>(count).fill(undefined);
  let next = -Infinity;
  for (const s of samples) {
    const i = count - 1 - Math.round((end - s.at) / PERIOD);
    const from = i - next <= 2 ? next : i;
    if (i >= 0) values.fill(s[key], Math.max(0, Math.min(from, i)), i + 1);
    next = i + 1;
  }
  return values;
}

/** Columns for tiles in rows of the same length: one row for a few, two for most processors. */
export const tileColumns = (count: number) =>
  Math.ceil(count / (count > 48 ? 4 : count > 24 ? 3 : count > 6 ? 2 : 1));

const GB = 1024 ** 3;

/** Blocks for the memory: one for each GB, or for every 2, 4... when there would be too many. The computer reports a little less than what is built in. */
export function memoryBlocks(capacity: number) {
  let count = Math.max(1, Math.round(capacity / GB));
  while (count > 32) count = Math.ceil(count / 2);
  return count;
}

const gb = (bytes: number) => Number((bytes / GB).toFixed(1));

/** "9.2 / 16 GB" */
export const memoryText = ({ free, capacity }: Reading) =>
  `${gb(capacity - free)} / ${gb(capacity)} GB`;
