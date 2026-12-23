import { expect, it } from "vitest";

import { DEFAULT_EFFECT } from "./constants";
import { CIRCUIT, effectCount, particle, traceShift } from "./effect";
import type { Effect } from "./types";

const snow: Effect = { ...DEFAULT_EFFECT, type: "snow" };

it("effectCount: none for None and what is drawn once, more on a larger box, within limits", () => {
  expect(effectCount(DEFAULT_EFFECT, 400, 200)).toBe(0);
  // Drawn once, not things to count.
  for (const type of ["waves", "hex", "circuit"] as const)
    expect(effectCount({ ...snow, type }, 400, 200)).toBe(0);
  const small = effectCount(snow, 300, 150);
  const large = effectCount(snow, 600, 300);
  expect(large).toBeGreaterThan(small);
  // A tiny card still shows some, a whole window not too many.
  expect(effectCount(snow, 40, 40)).toBe(12);
  expect(effectCount(snow, 4000, 2000)).toBe(160);
});

it("effectCount: Few halves Some, Many doubles it", () => {
  // 100 000 px².
  expect(effectCount(snow, 500, 200)).toBe(36);
  expect(effectCount({ ...snow, amount: "few" }, 500, 200)).toBe(18);
  expect(effectCount({ ...snow, amount: "many" }, 500, 200)).toBe(72);
});

it("particle: the same each time, and spread across the box", () => {
  expect(particle("sakura", 3, false)).toEqual(particle("sakura", 3, false));
  const xs = Array.from({ length: 40 }, (_, i) =>
    Number.parseFloat(particle("stars", i, false)["--x"]),
  );
  expect(Math.min(...xs)).toBeLessThan(10);
  expect(Math.max(...xs)).toBeGreaterThan(90);
  expect(new Set(xs).size).toBe(40);
});

it("particle: leaves take four autumn colors in turn", () => {
  const colors = Array.from(
    { length: 8 },
    (_, i) => particle("leaves", i, false)["--c"],
  );
  expect(new Set(colors).size).toBe(4);
  expect(colors[4]).toBe(colors[0]);
});

it("traceShift: a trace keeps to its edge on any size", () => {
  const [right, , middle, , , , left] = CIRCUIT;
  expect(traceShift(right, 400, 200)).toEqual({ x: 0, y: 0 });
  expect(traceShift(right, 600, 300)).toEqual({ x: 200, y: 0 });
  expect(traceShift(middle, 600, 300)).toEqual({ x: 200, y: 50 });
  expect(traceShift(left, 600, 300)).toEqual({ x: 0, y: 0 });
});
