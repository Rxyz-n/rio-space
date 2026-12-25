import { describe, expect, it } from "vitest";

import { sitesLayout } from "./sites";

const auto = { gapX: null, gapY: null };
const NAME = 22;

describe("sitesLayout", () => {
  it("as large as they fit, with their names", () => {
    const grid = (count: number, W: number, H: number) =>
      sitesLayout(count, { W, H, ...auto }, NAME, 1);
    expect(grid(4, 220, 232)).toMatchObject({ cols: 2, icon: 56, names: true });
    expect(grid(6, 220, 232)).toMatchObject({ cols: 3, names: true });
    expect(grid(9, 220, 232)).toMatchObject({ cols: 3, names: true });
    expect(grid(6, 160, 114)).toMatchObject({ cols: 3, names: false });
  });

  it("every icon is inside its key, and the keys inside the card unless it scrolls", () => {
    for (const name of [0, NAME])
      for (const gap of [null, 0, 30, 1000])
        for (const count of [2, 3, 6, 12, 30])
          for (const W of [20, 66, 216, 468])
            for (const H of [20, 66, 228, 468]) {
              const room = { W, H, gapX: gap, gapY: gap };
              const l = sitesLayout(count, room, name, 1);
              const rows = Math.ceil(count / l.cols);
              const w = (W - (l.cols - 1) * l.gapX) / l.cols;
              expect(l.icon).toBeGreaterThan(0);
              expect(l.icon).toBeLessThanOrEqual(w);
              if (l.row) continue;
              const h = (H - (rows - 1) * l.gapY) / rows;
              expect(l.icon + (l.names ? name : 0)).toBeLessThanOrEqual(h);
            }
  });

  it("scrolls when there are too many", () => {
    const l = sitesLayout(60, { W: 100, H: 100, ...auto }, NAME, 1);
    expect(l.names).toBe(false);
    expect(l.row).toBeGreaterThan(l.icon);
  });

  it("a low card shows a whole row", () => {
    const l = sitesLayout(8, { W: 334, H: 22, ...auto }, 0, 1);
    expect(l).toMatchObject({ cols: 8, row: 22 });
  });

  it("a typed gap is the distance between the keys", () => {
    const room = { W: 270, H: 260, gapX: 5, gapY: 0 };
    expect(sitesLayout(4, room, NAME, 1)).toMatchObject({ gapX: 5, gapY: 0 });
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
