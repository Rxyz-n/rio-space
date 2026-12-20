import { describe, expect, it } from "vitest";

import { DEFAULT_FRAME, DEFAULT_SIZE, KEEP_PX } from "@/model/constants";
import type { Frame, Rect } from "@/model/types";
import { COLS, cellsToPx, ROWS } from "./cells";
import { freeSpot, reachable, scrollSize } from "./place";
import { resizeRect, snapMove, snapResize } from "./snap";

const rect = (x: number, y: number, w: number, h: number): Rect => ({
  x,
  y,
  w,
  h,
});
const frame = (patch: Partial<Frame>): Frame => ({
  ...DEFAULT_FRAME,
  ...patch,
});
const size = { W: 1440, H: 810 };

describe("cells to px", () => {
  const screens = [
    [1440, 810],
    [1920, 1080],
    [2560, 1080],
    [1024, 768],
    [800, 1200],
    [500, 300],
  ];
  const frames = [
    frame({}),
    frame({ padding: [0, 0, 0, 0], gapX: 0, gapY: 0 }),
    frame({ padding: [10, 80, 30, 5], gapX: 24, gapY: 3 }),
    frame({ gapX: 300, gapY: 300 }),
  ];
  it.each(screens)("%i×%i: fills everything inside the padding", (W, H) => {
    for (const f of frames) {
      const toPx = cellsToPx(f, { W, H });
      const [t, r, b, l] = f.padding;
      expect(toPx(rect(0, 0, COLS, ROWS))).toEqual(
        rect(l, t, W - l - r, H - t - b),
      );
      const smallest = toPx(rect(5, 5, 3, 3));
      expect(smallest.w).toBeGreaterThan(0);
      expect(smallest.h).toBeGreaterThan(0);
    }
  });

  it.each([0, 1, 8, 13, 40])("gap %ipx is kept between cards", (gap) => {
    const toPx = cellsToPx(frame({ gapX: gap, gapY: gap }), size);
    for (let x = 4; x < COLS - 8; x++) {
      const a = toPx(rect(0, 0, x, 3));
      const b = toPx(rect(x, 7, 8, 5));
      expect(b.x - a.x - a.w).toBe(gap);
    }
  });
});

describe("scroll area", () => {
  const f = frame({ padding: [10, 20, 30, 40] });
  it("is the window while every card is inside, even at the very edge", () => {
    expect(scrollSize([], f, size)).toEqual(size);
    expect(scrollSize([rect(-50, -50, 1490, 860)], f, size)).toEqual(size);
  });
  it("grows sideways and down on its own, with the padding after the last card", () => {
    expect(scrollSize([rect(1400, 0, 100, 100)], f, size)).toEqual({
      W: 1520,
      H: 810,
    });
    expect(scrollSize([rect(0, 800, 100, 100)], f, size)).toEqual({
      W: 1440,
      H: 930,
    });
  });
  it("cards never get lost past the left and top edges, where it doesn't scroll", () => {
    expect(reachable(rect(-900, -900, 200, 100))).toEqual(
      rect(KEEP_PX - 200, KEEP_PX - 100, 200, 100),
    );
    expect(reachable(rect(-50, 9000, 200, 100))).toEqual(
      rect(-50, 9000, 200, 100),
    );
  });
});

describe("place of a new card", () => {
  const spot = (cards: Rect[], w = 240, h = 252) =>
    freeSpot({ w, h }, cards, DEFAULT_FRAME, size.W);

  it("starts at the padding, then goes a gap after the others, row by row", () => {
    const cards: Rect[] = [];
    for (let i = 0; i < 6; i++) cards.push(spot(cards));
    expect(cards.map((c) => [c.x, c.y])).toEqual([
      [12, 12],
      [264, 12],
      [516, 12],
      [768, 12],
      [1020, 12],
      [12, 276],
    ]);
  });
  it("fills a hole that is big enough", () => {
    const cards = [rect(12, 12, 100, 252), rect(376, 12, 1052, 252)];
    expect(spot(cards)).toEqual(rect(124, 12, 240, 252));
    expect(spot(cards, 241)).toMatchObject({ x: 12, y: 276 });
  });
  it("goes below a full page, and works in a window narrower than the card", () => {
    expect(spot([rect(0, 0, 1440, 810)])).toMatchObject({ x: 12, y: 822 });
    expect(freeSpot(DEFAULT_SIZE.clock, [], DEFAULT_FRAME, 300)).toMatchObject({
      x: 12,
      y: 12,
    });
  });
  it("ignores cards hanging over the top left corner when there is room", () => {
    expect(spot([rect(-190, -90, 200, 100)])).toMatchObject({ x: 22, y: 12 });
  });
});

describe("snap", () => {
  const around = (others: Rect[] = [], f = DEFAULT_FRAME) => ({
    others,
    frame: f,
    size,
  });

  it("leaves a card alone when nothing is near", () => {
    const live = rect(240, 300, 101, 77);
    expect(snapMove(live, around())).toEqual({ rect: live, guides: [] });
  });

  it("aligns starts, ends and centers with another card, and shows where", () => {
    const other = rect(500, 100, 200, 100);
    const at = (x: number) => snapMove(rect(x, 420, 80, 80), around([other]));
    expect(at(504)).toEqual({
      rect: rect(500, 420, 80, 80),
      guides: [{ kind: "line", rect: rect(500, 100, 1, 400) }],
    });
    expect(at(616)).toEqual({
      rect: rect(620, 420, 80, 80),
      guides: [{ kind: "line", rect: rect(700, 100, 1, 400) }],
    });
    expect(at(563).rect.x).toBe(560);
    expect(at(563).guides).toEqual([
      { kind: "line", rect: rect(600, 100, 1, 400) },
    ]);
  });

  it("lets go 12px away", () => {
    const other = around([rect(500, 100, 200, 100)]);
    expect(snapMove(rect(511, 400, 80, 80), other).rect.x).toBe(500);
    expect(snapMove(rect(512, 400, 80, 80), other).rect.x).toBe(512);
  });

  it("keeps the gap to a card beside it, not to one in another row", () => {
    const other = rect(500, 300, 200, 100);
    const beside = snapMove(rect(709, 330, 90, 200), around([other]));
    expect(beside.rect.x).toBe(712);
    expect(beside.guides).toEqual([
      { kind: "gap", rect: rect(700, 330, 12, 70) },
    ]);
    // The edge at 700, though the gap at 712 would be closer.
    expect(snapMove(rect(709, 600, 90, 90), around([other])).rect.x).toBe(700);
    const left = snapMove(rect(400, 330, 90, 200), around([other]));
    expect(left.rect.x).toBe(398);
    expect(left.guides[0].rect).toEqual(rect(488, 330, 12, 70));
  });

  it("no band when the gap is 0: the edges just touch", () => {
    const f = frame({ gapX: 0, gapY: 0 });
    const { rect: r, guides } = snapMove(
      rect(702, 330, 90, 200),
      around([rect(500, 300, 200, 100)], f),
    );
    expect(r.x).toBe(700);
    expect(guides.map((g) => g.kind)).toEqual(["line"]);
  });

  it("snaps to the frame's edges, padding and center", () => {
    const x = (live: number) =>
      snapMove(rect(live, 300, 101, 77), around()).rect.x;
    expect(x(2)).toBe(0);
    expect(x(10)).toBe(12);
    expect(x(1440 - 101 - 14)).toBe(1440 - 101 - 12);
    expect(x(1440 - 101 - 2)).toBe(1440 - 101);
    expect(x(672)).toBe(670);
  });

  it.each([360, 720, 1080])(
    "snaps edges and center to %ipx, a quarter line",
    (at) => {
      const x = (live: number) => snapMove(rect(live, 300, 100, 77), around());
      expect(x(at + 4).rect.x).toBe(at);
      expect(x(at - 50 + 4).rect.x).toBe(at - 50);
      expect(x(at - 100 + 4).rect.x).toBe(at - 100);
      expect(x(at + 4).guides).toEqual([
        { kind: "line", rect: rect(at, 0, 1, 810) },
      ]);
    },
  );

  it("snaps to quarter lines vertically, and when resizing", () => {
    // 810 / 4 falls between two px.
    const moved = snapMove(rect(500, 200, 100, 77), around());
    expect(moved.rect.y).toBe(203);
    expect(moved.guides).toHaveLength(1);
    const wider = rect(300, 300, 416, 77);
    expect(snapResize(wider, "e", around()).rect).toEqual(
      rect(300, 300, 420, 77),
    );
  });

  it("one line for several cards on it, as long as all of them", () => {
    const others = [rect(500, 100, 50, 50), rect(500, 700, 70, 50)];
    expect(snapMove(rect(501, 420, 90, 90), around(others)).guides).toEqual([
      { kind: "line", rect: rect(500, 100, 1, 650) },
    ]);
  });

  it("allows cards to overlap, and to go past the right and bottom edges", () => {
    const other = rect(500, 300, 300, 300);
    const inside = rect(560, 330, 100, 100);
    expect(snapMove(inside, around([other])).rect).toEqual(inside);
    const outside = rect(2000, 1500, 100, 100);
    expect(snapMove(outside, around()).rect).toEqual(outside);
  });

  it("resizing snaps only the dragged edge; the opposite one stays still", () => {
    const card = rect(300, 300, 100, 100);
    const other = rect(500, 100, 200, 100);
    const wider = resizeRect(card, "e", 97, 0);
    expect(snapResize(wider, "e", around([other]))).toEqual({
      rect: rect(300, 300, 200, 100),
      guides: [{ kind: "line", rect: rect(500, 100, 1, 300) }],
    });
    const left = resizeRect(card, "w", -286, 0);
    expect(snapResize(left, "w", around()).rect).toEqual(
      rect(12, 300, 388, 100),
    );
  });

  it("resizing never goes below 24px, even when snapping", () => {
    const card = rect(300, 300, 100, 100);
    const other = around([rect(320, 100, 200, 100)]);
    expect(snapResize(resizeRect(card, "e", -999, 0), "e", other).rect).toEqual(
      rect(300, 300, 24, 100),
    );
    expect(
      snapResize(resizeRect(card, "nw", 999, 999), "nw", other).rect,
    ).toEqual(rect(376, 376, 24, 24));
  });
});
