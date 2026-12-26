import { describe, expect, it } from "vitest";

import { bevelPieces } from "./bevel";
import { cutPath } from "./cut";

const round = (pieces: ReturnType<typeof bevelPieces>) =>
  pieces.map((p) => ({
    ...p,
    points: p.points.map(([x, y]) => [Math.round(x), Math.round(y)]),
  }));

describe("bevelPieces", () => {
  it("lights the top and left edges, shades the bottom and right ones", () => {
    const pieces = round(bevelPieces(cutPath([], [0, 0, 0, 0], 100, 50), 9));
    expect(pieces).toEqual([
      {
        points: [
          [0, 0],
          [100, 0],
          [91, 9],
          [9, 9],
        ],
        facing: 1,
      },
      {
        points: [
          [100, 0],
          [100, 50],
          [91, 41],
          [91, 9],
        ],
        facing: -1,
      },
      {
        points: [
          [100, 50],
          [0, 50],
          [9, 41],
          [91, 41],
        ],
        facing: -1,
      },
      {
        points: [
          [0, 50],
          [0, 0],
          [9, 9],
          [9, 41],
        ],
        facing: 1,
      },
    ]);
  });

  it("keeps the inner edge as far from a cut as from the sides", () => {
    const pieces = bevelPieces(
      cutPath(
        [{ type: "corner", corner: "topRight", size: 20 }],
        [0, 0, 0, 0],
        100,
        50,
      ),
      9,
    );
    const cut = pieces.find(
      ({ points: [a, b] }) => a[0] === 80 && b[0] === 100,
    )!;
    // Faces up and right: between the light and the dark.
    expect(cut.facing).toBe(0);
    const [, , c, d] = cut.points;
    // The inner edge runs along the cut, the line x - y = 80, 9 px in.
    const inside = ([x, y]: number[]) => (80 - x + y) / Math.SQRT2;
    expect(inside(c)).toBeCloseTo(9);
    expect(inside(d)).toBeCloseTo(9);
  });

  it("reaches outside the outline by the bleed", () => {
    const [top] = round(bevelPieces(cutPath([], [0, 0, 0, 0], 100, 50), 9, 4));
    expect(top.points).toEqual([
      [-4, -4],
      [104, -4],
      [91, 9],
      [9, 9],
    ]);
  });

  it("meets in clean corners when it is wider than the radius", () => {
    const pieces = bevelPieces(cutPath([], [16, 16, 16, 16], 240, 160), 32);
    /** The colors over a point. */
    const at = (x: number, y: number) =>
      pieces
        .filter(({ points }) =>
          points.every(([ax, ay], i) => {
            const [bx, by] = points[(i + 1) % points.length];
            return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= -1e-6;
          }),
        )
        .map(({ facing }) => facing);
    // On both sides of the line from the top right corner to the inner one.
    for (const d of [18, 24, 31]) {
      expect(at(240 - d - 1, d - 0.5)).toEqual([1]);
      expect(at(240 - d + 0.5, d + 1)).toEqual([-1]);
    }
    expect(at(207, 33)).toEqual([]);
  });

  it("stops where its sides meet, in the middle of the card", () => {
    const lowest = (size: number) =>
      Math.max(
        ...bevelPieces(cutPath([], [16, 16, 16, 16], 240, 160), size)
          .filter(({ facing }) => facing === 1)
          .flatMap(({ points }) => points)
          .filter(([x]) => x > 100 && x < 140)
          .map(([, y]) => y),
        0,
      );
    const area = (size: number) =>
      bevelPieces(cutPath([], [0, 0, 0, 0], 240, 160), size).reduce(
        (sum, { points }) =>
          sum +
          points.reduce((a, [x, y], i) => {
            const [u, v] = points[(i + 1) % points.length];
            return a + (x * v - u * y) / 2;
          }, 0),
        0,
      );
    expect(lowest(100)).toBeLessThanOrEqual(80);
    expect(area(80)).toBeCloseTo(240 * 160);
    expect(area(100)).toBeCloseTo(240 * 160);
  });
});
