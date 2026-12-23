import { clamp } from "@/utils";
import type { Effect, EffectAmount, EffectType } from "./types";

/** The effects made of many small things, which have an Amount. Waves, Hex and Circuit are drawn once instead. */
export type Particles = Exclude<
  EffectType,
  "none" | "waves" | "hex" | "circuit"
>;

/** How many for each 100 000 px² at Some, and the fewest and most at Some, whatever the size. */
const DENSITY: Record<Particles, [per: number, min: number, max: number]> = {
  sakura: [14, 6, 60],
  leaves: [19, 6, 60],
  snow: [36, 12, 160],
  rain: [56, 20, 220],
  stars: [45, 15, 200],
  fireflies: [12, 5, 50],
  hearts: [17, 6, 60],
  bubbles: [20, 6, 70],
  embers: [27, 8, 90],
};
const TIMES: Record<EffectAmount, number> = { few: 0.5, some: 1, many: 2 };

export const isParticles = (type: EffectType): type is Particles =>
  Object.hasOwn(DENSITY, type);

/** How many petals, flakes, stars... a box of w × h px shows: as dense on a large card as on a small one. None for an effect drawn once. */
export function effectCount({ type, amount }: Effect, w: number, h: number) {
  if (!isParticles(type)) return 0;
  const [per, min, max] = DENSITY[type];
  return Math.round(clamp((per * w * h) / 100_000, min, max) * TIMES[amount]);
}

/** Leaves while Auto, one each in turn. */
const AUTUMN = ["#c8442f", "#e07b2e", "#e3a83a", "#8a5a35"];

/** Spread evenly and the same on every load. */
const K = [0.7549, 0.5698, 0.4142, 0.618, 0.3247, 0.891, 0.2718];

/** Where the i-th one is and how it moves, as CSS variables. `big`: on the page, where petals, leaves and hearts are larger and slower, and rain takes longer to fall. */
export function particle(
  type: Particles,
  i: number,
  big: boolean,
): Record<string, string> {
  const r = (k: number) => ((i + 1) * K[k]) % 1;
  switch (type) {
    case "sakura": {
      const t = big ? 11 + r(0) * 8 : 7 + r(0) * 7;
      return {
        "--x": `${-8 + r(1) * 108}%`,
        "--s": `${big ? 12 + r(2) * 12 : 8 + r(2) * 7}px`,
        "--o": `${0.65 + r(3) * 0.35}`,
        "--t": `${t}s`,
        "--f": `${2.6 + r(4) * 2.6}s`,
        "--d": `${-r(5) * t}s`,
        "--dx": `${(big ? 60 : 20) + r(6) * (big ? 160 : 70)}px`,
      };
    }
    case "leaves": {
      // Slower and wider than petals.
      const t = big ? 12 + r(0) * 7 : 9 + r(0) * 7;
      return {
        "--x": `${-6 + r(1) * 106}%`,
        "--s": `${big ? 15 + r(2) * 10 : 12 + r(2) * 8}px`,
        "--o": `${0.8 + r(3) * 0.2}`,
        "--c": AUTUMN[i % AUTUMN.length],
        "--t": `${t}s`,
        "--f": `${3.4 + r(4) * 2.6}s`,
        "--d": `${-r(5) * t}s`,
        "--dx": `${(big ? 60 : 30) + r(6) * (big ? 140 : 70)}px`,
      };
    }
    case "snow": {
      // Nearer: larger, softer and faster.
      const z = r(0);
      const t = 11 - z * 6;
      return {
        "--x": `${-4 + r(1) * 104}%`,
        "--s": `${2 + z * 4.5}px`,
        "--b": `${z > 0.7 ? (z - 0.7) * 5 : 0}px`,
        "--o": `${0.45 + r(3) * 0.5}`,
        "--t": `${t}s`,
        "--f": `${2 + r(4) * 3}s`,
        "--d": `${-r(5) * t}s`,
        "--dx": `${-10 + r(6) * 30}px`,
      };
    }
    case "rain": {
      // Slanted: it drifts left by a fifth of the way down. Longer on the page, which is taller.
      const t = big ? 1.6 + r(0) * 1.2 : 1.1 + r(0) * 0.9;
      return {
        "--x": `${r(1) * 120}%`,
        "--s": `${12 + r(2) * 14}px`,
        "--o": `${0.35 + r(3) * 0.5}`,
        "--t": `${t}s`,
        "--d": `${-r(5) * t}s`,
      };
    }
    case "stars": {
      const t = 1.6 + r(0) * 3.4;
      return {
        "--x": `${r(1) * 100}%`,
        "--y": `${r(2) * 100}%`,
        "--s": `${1.2 + r(3) * 1.6}px`,
        "--t": `${t}s`,
        "--d": `${-r(5) * t * 2}s`,
      };
    }
    case "fireflies": {
      const t = 9 + r(0) * 9;
      const step = (k: number) => `${-46 + r(k) * 92}px`;
      return {
        "--x": `${8 + r(1) * 84}%`,
        "--y": `${10 + r(2) * 80}%`,
        "--t": `${t}s`,
        "--g": `${1.6 + r(3) * 2.4}s`,
        "--d": `${-r(5) * t}s`,
        "--ax": step(4),
        "--ay": step(6),
        "--bx": step(0),
        "--by": step(2),
        "--cx": step(1),
        "--cy": step(3),
      };
    }
    case "hearts": {
      const t = big ? 10 + r(0) * 7 : 7 + r(0) * 6;
      return {
        "--x": `${2 + r(1) * 92}%`,
        "--s": `${big ? 12 + r(2) * 10 : 9 + r(2) * 9}px`,
        "--o": `${0.55 + r(3) * 0.4}`,
        "--t": `${t}s`,
        "--f": `${2.2 + r(4) * 2}s`,
        "--d": `${-r(5) * t}s`,
        "--dx": `${-20 + r(6) * 40}px`,
      };
    }
    case "bubbles": {
      const t = 6 + r(0) * 7;
      return {
        "--x": `${r(1) * 96}%`,
        "--s": `${6 + r(2) * 18}px`,
        "--o": `${0.5 + r(3) * 0.5}`,
        "--t": `${t}s`,
        "--f": `${1.8 + r(4) * 2}s`,
        "--d": `${-r(5) * t}s`,
        "--dx": `${-14 + r(6) * 28}px`,
      };
    }
    case "embers": {
      const t = 3 + r(0) * 4;
      return {
        "--x": `${4 + r(1) * 92}%`,
        "--s": `${1.6 + r(2) * 2}px`,
        "--up": `${55 + r(3) * 55}cqh`,
        "--t": `${t}s`,
        "--f": `${1.2 + r(4) * 1.6}s`,
        "--d": `${-r(5) * t}s`,
        "--dx": `${-30 + r(6) * 60}px`,
      };
    }
  }
}

/** The three layers of waves, back to front: height in percent of the box, length of one wave, seconds to drift by one, opacity in percent. Lower on the page. */
export const waveLayers = (big: boolean): Record<string, string>[] =>
  [
    [44, 260, 11, 22],
    [36, 200, 7, 30],
    [27, 150, 5, 45],
  ].map(([hh, wave, time, o]) => ({
    "--hh": `${big ? hh / 2 : hh}%`,
    "--wave": `${wave}px`,
    "--time": `${time}s`,
    "--o": `${o}%`,
  }));

/** Traces drawn for a board of 400 × 200 px, each coming in from an edge and ending on a pad at x, y. On another size each keeps to its edge: ax, ay say how much of the difference in width and height it moves by, 1 for one along the right or bottom edge. t: seconds for its light to run along it, d0: how far into its run it starts. */
export const CIRCUIT = (
  [
    ["M400 28H336L306 58H256", 256, 58, 1, 0],
    ["M400 172H344L322 150H272", 272, 150, 1, 1],
    ["M400 102H366L346 82H296", 296, 82, 1, 0.5],
    ["M232 0V20L214 38H196", 196, 38, 0.55, 0],
    ["M244 200V178L226 160H204", 204, 160, 0.55, 1],
    ["M0 187H66L78 175H118", 118, 175, 0, 1],
    ["M0 14H48L60 26H92", 92, 26, 0, 0],
  ] as const
).map(([d, x, y, ax, ay], i) => ({
  d,
  x,
  y,
  ax,
  ay,
  t: 2.6 + ((i * 0.618) % 1) * 2.4,
  d0: ((i * 0.7549) % 1) * 4,
}));
export type Trace = (typeof CIRCUIT)[number];

/** How far a trace is moved on a box of w × h px. */
export const traceShift = ({ ax, ay }: Trace, w: number, h: number) => ({
  x: (w - 400) * ax,
  y: (h - 200) * ay,
});
