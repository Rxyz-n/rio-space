import { describe, expect, it } from "vitest";

import { sitesLayout } from "./sites";

const auto = { gapX: null, gapY: null };
const NAME = 23;

describe("sitesLayout", () => {
  it("grid: as large as they fit, with their names", () => {
    const grid = (count: number, W: number, H: number) =>
      sitesLayout(count, { W, H, ...auto }, NAME, 1);
    expect(grid(2, 216, 228)).toMatchObject({ cols: 2, icon: 56, names: true });
    expect(grid(4, 216, 228)).toMatchObject({ cols: 2, names: true });
    expect(grid(12, 270, 218)).toMatchObject({ cols: 4, names: true });
    expect(grid(6, 168, 114)).toMatchObject({ cols: 3, names: false });
  });

  it("every icon is inside the card, unless it has to scroll", () => {
    for (const name of [0, NAME])
      for (const gap of [null, 0, 30, 1000])
        for (const count of [2, 3, 6, 12, 30])
          for (const W of [20, 66, 216, 468])
            for (const H of [20, 66, 228, 468]) {
              const room = { W, H, gapX: gap, gapY: gap };
              const l = sitesLayout(count, room, name, 1);
              const rows = Math.ceil(count / l.cols);
              const wide = l.cols * l.cell + (l.cols - 1) * l.gapX;
              const row = l.icon + (l.names ? name : 0);
              expect(l.icon).toBeGreaterThan(0);
              expect(l.icon).toBeLessThanOrEqual(l.cell);
              expect(wide).toBeLessThanOrEqual(W + 0.01);
              if (l.icon > 28)
                expect(rows * row + (rows - 1) * l.gapY).toBeLessThanOrEqual(
                  H + 0.01,
                );
            }
  });

  it("a typed gap is the distance between the icons, with names or not", () => {
    for (const name of [0, NAME])
      for (const gap of [0, 5, 30])
        for (const count of [2, 4, 12]) {
          const room = { W: 270, H: 260, gapX: gap, gapY: gap };
          const l = sitesLayout(count, room, name, 1);
          expect(l.cols).toBeGreaterThan(1);
          expect(l.cell - l.icon + l.gapX).toBe(gap);
        }
    const tight = { W: 216, H: 228, gapX: 0, gapY: 0 };
    expect(sitesLayout(4, tight, NAME, 1).names).toBe(true);
  });

  it("one line in a long card, down or across", () => {
    const grid = (count: number, W: number, H: number) =>
      sitesLayout(count, { W, H, ...auto }, 0, 1);
    expect(grid(9, 528, 52).cols).toBe(9);
    expect(grid(5, 52, 268).cols).toBe(1);
  });

  it("the text size makes the icons larger", () => {
    const at = (scale: number) =>
      sitesLayout(2, { W: 600, H: 300, ...auto }, NAME * scale, scale);
    expect(at(2).icon).toBe(2 * at(1).icon);
  });
});
