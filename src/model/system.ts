import { clamp } from "@/utils";

/** What the computer reports. Processor times count up from when it started, for all cores together. */
export interface Reading {
  idle: number;
  total: number;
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

/** Percent of the processor used between two readings; null if no time passed. */
export const cpuUsage = (from: Reading, to: Reading) =>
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

/** Points of a graph 60 wide and 100 high, the newest sample at its right edge. */
export function graphPoints(samples: Sample[], key: "cpu" | "ram") {
  const end = samples.at(-1)?.at ?? 0;
  return samples.map(
    (s) => [60 - (60 * (end - s.at)) / SPAN, 100 - s[key]] as const,
  );
}

const GB = 1024 ** 3;
const gb = (bytes: number) => Number((bytes / GB).toFixed(1));

/** "9.2 / 16 GB" */
export const memoryText = ({ free, capacity }: Reading) =>
  `${gb(capacity - free)} / ${gb(capacity)} GB`;
