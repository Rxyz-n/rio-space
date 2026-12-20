import { expect, it } from "vitest";

import type { Reading, Sample } from "./system";
import {
  addSample,
  cpuUsage,
  graphPoints,
  memoryText,
  ramUsage,
  SPAN,
} from "./system";

const GB = 1024 ** 3;
const reading = (patch: Partial<Reading>): Reading => ({
  idle: 0,
  total: 0,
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

it("graphPoints: places samples by time, the newest at the right", () => {
  const samples = [sample(1000, 10, 50), sample(31_000, 100, 60)];
  expect(graphPoints(samples, "cpu")).toEqual([
    [30, 90],
    [60, 0],
  ]);
  expect(graphPoints(samples, "ram")[1]).toEqual([60, 40]);
  expect(graphPoints([], "cpu")).toEqual([]);
});
