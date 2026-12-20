import { describe, expect, it } from "vitest";

import { sitesLayout } from "./sites";

const auto = { gapX: null, gapY: null };
const NAME = 23;

describe("sitesLayout", () => {
  it("grid: as large as they fit, with their names", () => {
    const grid = (count: number, W: number, H: number) =>
      sitesLayout("grid", count, { W, H, ...auto }, NAME, 1);
    expect(grid(2, 216, 228)).toMatchObject({ cols: 2, icon: 56, names: true });
    expect(grid(4, 216, 228)).toMatchObject({ cols: 2, names: true });
    expect(grid(12, 270, 218)).toMatchObject({ cols: 4, names: true });
    expect(grid(6, 168, 114)).toMatchObject({ cols: 3, names: false });
  });

  it("every icon is inside the card, unless it has to scroll", () => {
    for (const look of ["grid", "dock"] as const)
      for (const name of [0, NAME])
        for (const gap of [null, 0, 30, 1000])
          for (const count of [2, 3, 6, 12, 30])
            for (const W of [20, 66, 216, 468])
              for (const H of [20, 66, 228, 468]) {
                const room = { W, H, gapX: gap, gapY: gap };
                const l = sitesLayout(look, count, room, name, 1);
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

  it("dock: one line along the card, or several when there are too many", () => {
    const dock = (count: number, W: number, H: number) =>
      sitesLayout("dock", count, { W, H, ...auto }, NAME, 1);
    expect(dock(9, 528, 52)).toMatchObject({ cols: 9, names: false });
    expect(dock(5, 52, 268)).toMatchObject({ cols: 1, names: false });
    expect(dock(30, 528, 120).cols).toBeLessThan(30);
  });

  it("the text size makes the icons larger", () => {
    const at = (scale: number) =>
      sitesLayout("grid", 2, { W: 600, H: 300, ...auto }, NAME * scale, scale);
    expect(at(2).icon).toBe(2 * at(1).icon);
  });
});
