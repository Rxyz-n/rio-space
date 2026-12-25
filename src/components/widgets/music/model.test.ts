import { describe, expect, it } from "vitest";

import {
  barsOf,
  clockText,
  FLAT_WAVE,
  nameOfFile,
  spectrumOf,
  WAVE_PARTS,
  waveOf,
} from "./model";

it("barsOf: each bar is the tallest it stands for", () => {
  expect(barsOf([1, 5, 2, 9, 3, 4], 3)).toEqual([5, 9, 4]);
  expect(barsOf([1, 5], 4)).toEqual([1, 1, 5, 5]);
});

describe("waveOf", () => {
  it("measures each part against the loudest", () => {
    const samples = new Float32Array(WAVE_PARTS * 10);
    samples.fill(0.5, 0, 10);
    samples.fill(-0.25, 10, 20);
    const wave = waveOf([samples, samples.map((n) => -n)]);
    expect(wave.slice(0, 3)).toEqual([100, 50, 0]);
    expect(wave).toHaveLength(WAVE_PARTS);
  });
  it("is flat for silence", () => {
    expect(waveOf([new Float32Array(600)])).toEqual(FLAT_WAVE);
  });
});

it("clockText", () => {
  expect([0, 9.9, 228, 3729].map(clockText)).toEqual([
    "0:00",
    "0:09",
    "3:48",
    "1:02:09",
  ]);
});

it("nameOfFile", () => {
  expect(["a.b.mp3", "song", ".mp3"].map(nameOfFile)).toEqual([
    "a.b",
    "song",
    "Song",
  ]);
});

describe("spectrumOf", () => {
  /** Notes 10 Hz apart, silent but for one. */
  const only = (hz: number) => {
    const notes = new Uint8Array(2048);
    notes[hz / 10] = 255;
    return notes;
  };
  const tallest = (hz: number) => {
    const bars = spectrumOf(only(hz), 10, 48);
    return bars.indexOf(Math.max(...bars));
  };

  it("is flat without sound", () => {
    expect(spectrumOf(new Uint8Array(2048), 10, 48)).toEqual(Array(48).fill(0));
  });
  it("puts low notes on the left and high ones on the right", () => {
    expect(tallest(50)).toBeLessThan(4);
    expect(tallest(750)).toBeGreaterThan(20);
    expect(tallest(750)).toBeLessThan(28);
    expect(tallest(13900)).toBe(47);
  });
  it("misses no note where a bar has many", () => {
    for (let hz = 2000; hz < 13900; hz += 10)
      expect(Math.max(...spectrumOf(only(hz), 10, 48))).toBeGreaterThan(1);
  });
});
