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
});
