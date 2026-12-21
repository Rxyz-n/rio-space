import { expect, it } from "vitest";

import type { Reading, Sample } from "./cpu-ram";
import {
  addSample,
  cpuUsage,
  graphLines,
  lastSamples,
  memoryBlocks,
  memoryText,
  ramUsage,
  SPAN,
  tileColumns,
} from "./cpu-ram";

const GB = 1024 ** 3;
const reading = (patch: Partial<Reading>): Reading => ({
  idle: 0,
  total: 0,
  threads: [],
  free: 4 * GB,
  capacity: 16 * GB,
  ...patch,
});
const sample = (at: number, cpu = 0, ram = 0): Sample => ({ at, cpu, ram });

it("cpuUsage: the busy part of the time between two readings", () => {
  const from = reading({ idle: 900, total: 1000 });
  expect(cpuUsage(from, reading({ idle: 975, total: 1100 }))).toBe(25);
  expect(cpuUsage(from, reading({ idle: 900, total: 1100 }))).toBe(100);
  expect(cpuUsage(from, from)).toBeNull();
});

it("shows memory as a percentage and in GB", () => {
  expect(ramUsage(reading({}))).toBe(75);
  expect(memoryText(reading({}))).toBe("12 / 16 GB");
  expect(memoryText(reading({ free: 6.8 * GB }))).toBe("9.2 / 16 GB");
});

it("addSample: keeps just enough to fill the graph", () => {
  let samples: Sample[] = [];
  for (let at = 0; at <= SPAN + 6000; at += 2000)
    samples = addSample(samples, sample(at));
  expect(samples[0].at).toBe(4000);
  // After a long pause only the new one is left.
  expect(addSample(samples, sample(SPAN * 5))).toEqual([sample(SPAN * 5)]);
});

it("graphLines: places samples by time, the newest at the right", () => {
  const samples = [sample(1000, 10, 50), sample(6000, 100, 60)];
  expect(graphLines(samples, "cpu")).toEqual([
    [
      [55, 90],
      [60, 0],
    ],
  ]);
  expect(graphLines(samples, "ram")[0][1]).toEqual([60, 40]);
  expect(graphLines([], "cpu")).toEqual([]);
});

it("graphLines: no line over the time the tab was hidden", () => {
  const samples = [0, 2000, 32_000, 34_000].map((at) => sample(at));
  const places = graphLines(samples, "cpu").map((l) => l.map(([x]) => x));
  expect(places).toEqual([
    [26, 28],
    [58, 60],
  ]);
});

it("lastSamples: one place for each period, empty where nothing was measured", () => {
  // The tab was hidden between the second and the third.
  const samples = [sample(1000, 10), sample(3004, 20), sample(11_001, 30)];
  expect(lastSamples(samples, "cpu", 7)).toEqual([
    undefined,
    10,
    20,
    undefined,
    undefined,
    undefined,
    30,
  ]);
  expect(lastSamples(samples, "cpu", 2)).toEqual([undefined, 30]);
  expect(lastSamples([], "cpu", 2)).toEqual([undefined, undefined]);
});

it("lastSamples: no gap before a sample that came a little late", () => {
  const samples = [sample(0, 10), sample(5600, 20), sample(7600, 30)];
  expect(lastSamples(samples, "cpu", 5)).toEqual([10, 20, 20, 20, 30]);
});

it("tileColumns: full rows for common processors", () => {
  const columns = [4, 8, 12, 16, 24, 32, 64].map(tileColumns);
  expect(columns).toEqual([4, 4, 6, 8, 12, 11, 16]);
});

it("memoryBlocks: one for each GB built in, fewer when there is a lot", () => {
  const blocks = [7.9, 15.7, 31.8, 63.9, 127.7].map((n) =>
    memoryBlocks(n * GB),
  );
  expect(blocks).toEqual([8, 16, 32, 32, 32]);
});
