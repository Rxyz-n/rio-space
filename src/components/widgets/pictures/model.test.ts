import { describe, expect, it } from "vitest";

import { newPicture } from "@/model/constants";
import type { Point } from "@/model/types";
import type { Size } from "./model";
import {
  bringIn,
  gapBetween,
  mosaicOf,
  OPEN_GROW,
  ontoTile,
  openLength,
  panelsOf,
  picturesAt,
  placeOf,
  stepOf,
  stripsOf,
  swapAt,
  tileBox,
  wholeBox,
} from "./model";

const names = (count: number) =>
  Array.from({ length: count }, (_, i) => `p${i}`);
const AUTO = { gapX: null, gapY: null };
const SIZES: Size[] = [
  { w: 30, h: 30 },
  { w: 168, h: 114 },
  { w: 270, h: 218 },
  { w: 368, h: 218 },
  { w: 168, h: 218 },
  { w: 800, h: 500 },
  { w: 1400, h: 120 },
  { w: 90, h: 900 },
];

describe("picturesAt", () => {
  it("in order: each picture in turn, then from the start again", () => {
    const steps = [0, 1, 2, 3, -1].map((s) => picturesAt(names(3), s, ""));
    expect(steps.map((s) => s[0])).toEqual(["p0", "p1", "p2", "p0", "p2"]);
    expect(steps[1]).toEqual(["p1", "p2", "p0"]);
    expect(placeOf(-1, 3)).toBe(2);
  });

  it("shuffled: every picture once a round, never the same one twice in a row", () => {
    for (const count of [1, 2, 3, 4, 7])
      for (const seed of ["a", "card-2", "x9"]) {
        const images = names(count);
        const shown = Array.from(
          { length: count * 60 },
          (_, i) => picturesAt(images, i - count * 5, seed)[0],
        );
        for (let i = 0; i < shown.length; i += count)
          expect(shown.slice(i, i + count).sort()).toEqual(images);
        if (count > 1)
          for (let i = 1; i < shown.length; i++)
            expect(shown[i]).not.toBe(shown[i - 1]);
      }
  });

  it("shuffled: rounds and cards have orders of their own, the same each time", () => {
    const images = names(8);
    const first = picturesAt(images, 0, "a");
    expect(picturesAt(images, 0, "a")).toEqual(first);
    expect(picturesAt(images, 8, "a")).not.toEqual(first);
    expect(picturesAt(images, 0, "b")).not.toEqual(first);
    expect([...first].sort()).toEqual(images);
  });

  it("no pictures", () => expect(picturesAt([], 5, "a")).toEqual([]));
});

it("stepOf: follows the clock of the computer, or the times it was opened", () => {
  const at = (day: number, hour: number, minute = 0) =>
    new Date(2026, 11, day, hour, minute);
  expect(stepOf("tab", at(19, 8), 4)).toBe(4);
  expect(stepOf("day", at(19, 0), 0)).toBe(stepOf("day", at(19, 23, 59), 9));
  expect(stepOf("day", at(20, 0), 0)).toBe(stepOf("day", at(19, 23), 0) + 1);
  expect(stepOf("hour", at(20, 0), 0)).toBe(stepOf("hour", at(19, 23), 0) + 1);
});

it("swapAt: the picture that waited longest comes in, the other waits last", () => {
  const once = swapAt(names(5), 1, 3);
  expect(once).toEqual(["p0", "p3", "p2", "p4", "p1"]);
  expect(swapAt(once, 1, 3)).toEqual(["p0", "p4", "p2", "p1", "p3"]);
});

it("bringIn: a picture that doesn't show changes places with the first", () => {
  const ids = (image: string, shown: number) =>
    bringIn(names(5).map(newPicture), image, shown).map((p) => p.image);
  expect(ids("p3", 2)).toEqual(["p3", "p1", "p2", "p0", "p4"]);
  expect(ids("p1", 2)).toEqual(names(5));
  expect(ids("", 2)).toEqual(names(5));
});

describe("mosaicOf", () => {
  it("covers every cell once, whatever the number of pictures", () => {
    for (const size of SIZES)
      for (let count = 1; count <= 40; count++) {
        const { cols, rows, tiles } = mosaicOf(count, size);
        const cells = tiles.flatMap((t) =>
          Array.from(
            { length: t.w * t.h },
            (_, i) => (t.y + Math.floor(i / t.w)) * cols + t.x + (i % t.w),
          ),
        );
        expect(cells.sort((a, b) => a - b)).toEqual(
          Array.from({ length: cols * rows }, (_, i) => i),
        );
        expect(tiles.length).toBeLessThanOrEqual(count);
      }
  });

  it("shows every picture when there is room", () => {
    for (const size of SIZES.slice(2, 6))
      for (let count = 1; count <= 5; count++)
        expect(mosaicOf(count, size).tiles).toHaveLength(count);
  });

  it("the grids of the mockup", () => {
    const shape = (size: Size) => {
      const { cols, rows, tiles } = mosaicOf(9, size);
      return `${cols}x${rows}: ${tiles.length}`;
    };
    expect(SIZES.slice(1, 5).map(shape)).toEqual([
      "3x2: 3",
      "3x3: 6",
      "5x3: 9",
      "2x4: 5",
    ]);
  });
});

/** Area of a polygon. */
const areaOf = (points: Point[]) =>
  Math.abs(
    points.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = points[(i + 1) % points.length];
      return sum + x * nextY - nextX * y;
    }, 0),
  ) / 2;
/** Which way each corner turns: another way than usual once two sides cross. */
const turnsOf = (points: Point[]) =>
  points.map(([x, y], i) => {
    const [bx, by] = points[(i + 1) % points.length];
    const [cx, cy] = points[(i + 2) % points.length];
    return Math.sign((bx - x) * (cy - by) - (by - y) * (cx - bx));
  });

describe("panelsOf", () => {
  it("stays inside the card and fills it, but for the gaps", () => {
    for (const size of SIZES)
      for (const count of [1, 2, 3, 9]) {
        const panels = panelsOf(count, size, AUTO);
        expect(panels.length).toBeLessThanOrEqual(count);
        for (const [x, y] of panels.flat()) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(size.w);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(size.h);
        }
        const gaps = (panels.length - 1) * 7 * (size.w + size.h);
        const empty =
          size.w * size.h - panels.reduce((sum, p) => sum + areaOf(p), 0);
        expect(empty).toBeGreaterThan(-0.01);
        expect(empty).toBeLessThanOrEqual(gaps);
      }
  });

  it("keeps the gap between panels side by side, or one above the other", () => {
    const gaps = { gapX: 20, gapY: 30 };
    const [left, right] = panelsOf(2, { w: 400, h: 200 }, gaps);
    expect(right[0][0] - left[1][0]).toBeCloseTo(20);
    const [top, bottom] = panelsOf(2, { w: 200, h: 400 }, gaps);
    expect(bottom[0][1] - top[1][1]).toBeCloseTo(30);
  });

  it("panels never cross, however large the gap", () => {
    const gaps = { gapX: 1000, gapY: 1000 };
    for (const size of SIZES)
      expect(panelsOf(9, size, gaps).map(turnsOf)).toEqual(
        panelsOf(9, size, AUTO).map(turnsOf),
      );
  });

  it("fewer panels on small cards", () => {
    expect(SIZES.map((size) => panelsOf(9, size, AUTO).length)).toEqual([
      1, 2, 3, 3, 3, 3, 3, 3,
    ]);
  });
});

it("stripsOf: as many as there is room for", () => {
  expect([270, 368, 168, 218].map((l) => stripsOf(9, l))).toEqual([5, 6, 3, 4]);
  expect(stripsOf(2, 800)).toBe(2);
  expect(stripsOf(50, 2000)).toBe(10);
  expect(stripsOf(9, 20)).toBe(1);
});

describe("ontoTile", () => {
  const size = { w: 400, h: 300 };
  const tile = { x: 50, y: 60, w: 100, h: 100 };
  /** What is left to see of the picture, in px of the card. */
  const seen = (picture: Size, at: Parameters<typeof ontoTile>[2]) => {
    const whole = wholeBox(picture, size);
    const { x, y, scale, cut } = ontoTile(whole, tile, at);
    const [top, right, bottom, left] = cut.map((side) => side * scale);
    return {
      x: whole.x + x + left,
      y: whole.y + y + top,
      w: whole.w * scale - left - right,
      h: whole.h * scale - top - bottom,
    };
  };

  it("fill: covers the tile, whichever part of the picture shows", () => {
    for (const picture of [
      { w: 1600, h: 900 },
      { w: 600, h: 1900 },
      { w: 50, h: 50 },
    ])
      for (const [x, y] of [
        [50, 25],
        [0, 100],
      ]) {
        const box = seen(picture, { x, y, fit: "fill", scale: 100 });
        for (const side of ["x", "y", "w", "h"] as const)
          expect(box[side]).toBeCloseTo(tile[side]);
      }
  });

  it("fit: the whole picture, inside the tile", () => {
    const box = seen(
      { w: 1600, h: 800 },
      { x: 50, y: 50, fit: "fit", scale: 100 },
    );
    expect(box.w).toBeCloseTo(100);
    expect(box.h).toBeCloseTo(50);
    expect(box.y).toBeCloseTo(85);
  });

  it("scale: the picture grows from its x, y point, as on its tile", () => {
    const picture = { w: 1600, h: 800 };
    const { scale } = ontoTile(wholeBox(picture, size), tile, {
      x: 0,
      y: 0,
      fit: "fit",
      scale: 200,
    });
    // At 100% it would be 100 px wide in the tile, its corner on the tile's.
    expect(wholeBox(picture, size).w * scale).toBeCloseTo(200);
    const box = seen(picture, { x: 0, y: 0, fit: "fit", scale: 200 });
    for (const side of ["x", "y", "w", "h"] as const)
      expect(box[side]).toBeCloseTo(tile[side]);
  });

  it("tiles end at the edges of the card, whatever the gap", () => {
    for (const card of SIZES)
      for (const gaps of [AUTO, { gapX: 0, gapY: 30 }]) {
        const mosaic = mosaicOf(12, card);
        const boxes = mosaic.tiles.map((t) => tileBox(mosaic, t, card, gaps));
        expect(Math.max(...boxes.map((b) => b.x + b.w))).toBeCloseTo(card.w);
        expect(Math.max(...boxes.map((b) => b.y + b.h))).toBeCloseTo(card.h);
      }
  });
});

it("openLength: the open strip and the others fill the accordion", () => {
  const open = openLength(5, 400, 12);
  expect(open + 4 * (open / OPEN_GROW) + 4 * 12).toBeCloseTo(400);
});

it("gapBetween: the card's gap, but never more than half of the room", () => {
  expect(gapBetween(null, 4, 400)).toBe(4);
  expect(gapBetween(0, 4, 400)).toBe(0);
  expect(gapBetween(20, 4, 400)).toBe(20);
  expect(gapBetween(1000, 4, 400)).toBe(50);
});
