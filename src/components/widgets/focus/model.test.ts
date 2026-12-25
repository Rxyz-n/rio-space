import { describe, expect, it } from "vitest";

import type { Run } from "./model";
import {
  columnsOf,
  current,
  FIRST_RUN,
  leftText,
  nameOf,
  pause,
  progressOf,
  roundOf,
  skip,
  start,
} from "./model";

const MIN = 60_000;
const T = new Date(2026, 11, 19, 14, 0).getTime();
const settings = { work: 25, rest: 5, longRest: 15, rounds: 4 };
/** A timer started at T, at this step of the set. */
const started = (step: number) => start({ ...FIRST_RUN, step }, settings, T);
const waitingAt = (step: number): Run => ({ ...FIRST_RUN, step });

it("a set: four rounds of focus, each with its break, the last one long", () => {
  const steps = Array.from({ length: 8 }, (_, i) => i);
  expect(steps.map((i) => `${nameOf(i, 4)} ${roundOf(i)}`)).toEqual([
    "Focus 1",
    "Break 1",
    "Focus 2",
    "Break 2",
    "Focus 3",
    "Break 3",
    "Focus 4",
    "Long break 4",
  ]);
});

describe("current", () => {
  it("nothing changes before the end, nor while paused or not started", () => {
    const run = started(0);
    expect(current(run, settings, T + 25 * MIN - 1)).toBe(run);
    const paused = pause(run, T + MIN);
    expect(current(paused, settings, T + 1e9)).toBe(paused);
    expect(current(FIRST_RUN, settings, T)).toBe(FIRST_RUN);
  });

  it("the break follows focus by itself, from the moment focus ended", () => {
    const now = T + 27 * MIN;
    const run = current(started(2), settings, now);
    expect(run).toMatchObject({ step: 3, length: 5 * MIN, end: T + 30 * MIN });
    expect(progressOf(run, settings, now).left).toBe(3 * MIN);
  });

  it("after the break, the next round waits", () => {
    expect(current(started(0), settings, T + 30 * MIN)).toEqual(waitingAt(2));
    expect(current(started(0), settings, T + 1e9)).toEqual(waitingAt(2));
    expect(current(started(1), settings, T + 5 * MIN)).toEqual(waitingAt(2));
  });

  it("the last round has a long break, then a new set", () => {
    expect(current(started(6), settings, T + 39 * MIN).step).toBe(7);
    expect(current(started(6), settings, T + 40 * MIN)).toEqual(FIRST_RUN);
  });
});

it("other numbers of rounds: the long break follows the last one", () => {
  const two = { ...settings, rounds: 2 };
  const last = start({ ...FIRST_RUN, step: 2 }, two, T);
  const rest = current(last, two, T + 26 * MIN);
  expect(nameOf(rest.step, 2)).toBe("Long break");
  expect(rest.end).toBe(T + 40 * MIN);
  expect(current(last, two, T + 40 * MIN)).toEqual(FIRST_RUN);
  expect(skip(waitingAt(3), two, T)).toEqual(FIRST_RUN);
  expect(nameOf(1, 1)).toBe("Long break");
});

describe("start, pause and skip", () => {
  it("goes on from where it was paused", () => {
    const paused = pause(started(0), T + 10 * MIN);
    expect(progressOf(paused, settings, T + 1e9).left).toBe(15 * MIN);
    const again = start(paused, settings, T + 60 * MIN);
    expect(again).toMatchObject({ length: 25 * MIN, end: T + 75 * MIN });
  });

  it("new lengths only count for steps that haven't started", () => {
    const other = { work: 50, rest: 10, longRest: 30, rounds: 4 };
    expect(progressOf(started(0), other, T).length).toBe(25 * MIN);
    expect(progressOf(waitingAt(2), other, T).length).toBe(50 * MIN);
    expect(current(started(0), settings, T + 26 * MIN).length).toBe(5 * MIN);
  });

  it("skipping keeps running, or waiting", () => {
    const now = T + MIN;
    expect(skip(started(0), settings, now)).toEqual(
      start(waitingAt(1), settings, now),
    );
    expect(skip(started(7), settings, now)).toEqual(
      start(FIRST_RUN, settings, now),
    );
    expect(skip(pause(started(0), now), settings, now)).toEqual(waitingAt(1));
  });
});

it("leftText: rounds up", () => {
  expect(leftText(25 * MIN)).toBe("25:00");
  expect(leftText(25 * MIN - 1)).toBe("25:00");
  expect(leftText(61_000)).toBe("01:01");
  expect(leftText(1)).toBe("00:01");
  expect(leftText(0)).toBe("00:00");
});

it("columnsOf: a short break is one row", () => {
  expect([1, 3, 5, 15, 25, 26, 50, 99].map(columnsOf)).toEqual([
    1, 3, 5, 5, 5, 10, 10, 10,
  ]);
});
