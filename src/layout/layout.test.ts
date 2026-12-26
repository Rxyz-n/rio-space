import { describe, expect, it } from "vitest";

import { DEFAULT_FRAME, DEFAULT_SIZE } from "@/model/constants";
import type { Four, Frame, Rect } from "@/model/types";
import { align, alignAt, distribute } from "./arrange";
import { follow } from "./follow";
import {
  bandOver,
  bandSpan,
  dragGap,
  seamAt,
  seamBetween,
  seamsOf,
} from "./gap";
import { dragPadding, paddingAt, sidesOf } from "./padding";
import { freeSpot, scrollSize } from "./place";
import type { Contents, Surroundings } from "./snap";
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
});

describe("place of a new card", () => {
  const spot = (cards: Rect[], w = 240, h = 252) =>
    freeSpot({ w, h }, cards, DEFAULT_FRAME, size);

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
    expect(
      freeSpot(DEFAULT_SIZE.clock, [], DEFAULT_FRAME, { W: 300, H: 300 }),
    ).toMatchObject({
      x: 12,
      y: 12,
    });
  });
  it("ignores cards hanging over the top left corner when there is room", () => {
    expect(spot([rect(-190, -90, 200, 100)])).toMatchObject({ x: 22, y: 12 });
  });
  it("goes to the top left corner of a full page that clips", () => {
    const clip = frame({ overflow: "clip" });
    const full = [rect(0, 0, 1440, 700)];
    expect(freeSpot({ w: 240, h: 86 }, full, clip, size)).toMatchObject({
      x: 12,
      y: 712,
    });
    expect(freeSpot({ w: 240, h: 87 }, full, clip, size)).toMatchObject({
      x: 12,
      y: 12,
    });
  });
});

describe("snap", () => {
  const around = (others: Rect[] = [], f = DEFAULT_FRAME) => ({
    others,
    frame: f,
    size,
  });

  it("leaves a card alone when nothing is near", () => {
    const live = rect(400, 380, 101, 77);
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
    const beside = snapMove(rect(709, 340, 90, 200), around([other]));
    expect(beside.rect.x).toBe(712);
    expect(beside.guides).toEqual([
      { kind: "gap", rect: rect(700, 12, 12, 786) },
    ]);
    // The edge at 700, though the gap at 712 would be closer.
    expect(snapMove(rect(709, 600, 90, 90), around([other])).rect.x).toBe(700);
    const left = snapMove(rect(400, 340, 90, 200), around([other]));
    expect(left.rect.x).toBe(398);
    expect(left.guides[0].rect).toEqual(rect(488, 12, 12, 786));
  });

  it("beside a card, keeps the gap rather than touch it", () => {
    const other = around([rect(500, 300, 200, 100)]);
    expect(snapMove(rect(703, 340, 90, 200), other).rect.x).toBe(712);
    expect(snapMove(rect(397, 340, 100, 200), other).rect.x).toBe(388);
  });

  it("no band when the gap is 0: the edges just touch", () => {
    const f = frame({ gapX: 0, gapY: 0 });
    const { rect: r, guides } = snapMove(
      rect(702, 340, 90, 200),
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

  it("fills the whole padding on each side the card keeps it", () => {
    const f = frame({ padding: [10, 20, 30, 40] });
    const guides = (x: number, y: number) =>
      snapMove(rect(x, y, 160, 30), around([], f)).guides;
    expect(guides(43, 12)).toEqual([
      { kind: "gap", rect: rect(0, 0, 40, 810) },
      { kind: "gap", rect: rect(0, 0, 1440, 10) },
    ]);
    expect(guides(1440 - 160 - 22, 810 - 30 - 32)).toEqual([
      { kind: "gap", rect: rect(1420, 0, 20, 810) },
      { kind: "gap", rect: rect(0, 780, 1440, 30) },
    ]);
  });

  it("in a Group, snaps to its sixths; on a side too short for that, only to its middle", () => {
    const group = (h: number) => ({
      others: [],
      frame: frame({}),
      size: { W: 1200, H: h },
      inGroup: true,
    });
    const at = (x: number, y: number, h: number) =>
      snapMove(rect(x, y, 101, 77), group(h)).rect;
    for (const part of [200, 400, 600, 800, 1000])
      expect(at(part + 5, 300, 900).x).toBe(part);
    // A tenth of it, which only the page has.
    expect(at(120 + 5, 300, 900).x).toBe(125);
    expect(at(300, 100 + 5, 600).y).toBe(100);
    expect(at(300, 50 + 5, 300).y).toBe(55);
    expect(at(300, 150 + 5, 300).y).toBe(150);
  });

  it("only a line at the frame's edge when there is no padding", () => {
    const f = frame({ padding: [0, 0, 0, 0] });
    expect(snapMove(rect(3, 300, 101, 77), around([], f)).guides).toEqual([
      { kind: "line", rect: rect(0, 0, 1, 810) },
    ]);
  });

  it.each([144, 720, 1296])(
    "snaps edges and center to %ipx, a tenth line",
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

  it("snaps to tenth lines vertically, and when resizing", () => {
    const moved = snapMove(rect(500, 85, 100, 50), around());
    expect(moved.rect.y).toBe(81);
    expect(moved.guides).toHaveLength(1);
    const wider = rect(300, 300, 560, 77);
    expect(snapResize(wider, "e", around()).rect).toEqual(
      rect(300, 300, 564, 77),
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
    const inside = rect(620, 370, 100, 100);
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

  it("a Group's edges snap to the cards in it: at its padding, touching, or a gap from one that follows the edge", () => {
    const group = rect(303, 203, 500, 300);
    const still = {
      rect: rect(16, 20, 200, 100),
      follows: { x: false, y: false },
    };
    const goes = {
      rect: rect(372, 20, 100, 80),
      follows: { x: true, y: false },
    };
    // Inside a 4px border and a 30px label.
    const inside = (...cards: Contents["cards"]) => ({
      ...around(),
      contents: {
        area: {
          W: 492,
          H: 262,
          padding: [20, 20, 20, 20] as Four,
          gapX: 10,
          gapY: 10,
        },
        room: [34, 4, 4, 4] as Four,
        cards,
      },
    });
    const to = (handle: string, w: number, contents: Surroundings) => {
      const by = w - group.w;
      const live = resizeRect(group, handle, handle === "e" ? by : -by, 0);
      return snapResize(live, handle, contents);
    };
    // 216px to the end of the card, the padding, and the borders.
    const right = to("e", 249, inside(still));
    expect(right.rect).toEqual(rect(303, 203, 244, 300));
    expect(right.guides).toEqual([
      { kind: "gap", inside: true, rect: rect(523, 237, 20, 262) },
    ]);
    expect(to("e", 227, inside(still)).rect.w).toBe(224);
    // From the left the card comes along: the same width, the right edge still.
    const left = to("w", 249, inside(still));
    expect(left.rect).toEqual(rect(559, 203, 244, 300));
    expect(left.guides).toEqual([
      { kind: "gap", inside: true, rect: rect(779, 237, 20, 262) },
    ]);
    // The second card, 20px from the right, meets the first: 216 + 10 + 100 + 20.
    const both = to("e", 350, inside(still, goes));
    expect(both.rect.w).toBe(354);
    expect(both.guides).toEqual([
      { kind: "gap", inside: true, rect: rect(523, 257, 10, 222) },
    ]);
    // Alone, it stops at the left padding.
    expect(to("e", 150, inside(goes)).rect.w).toBe(148);
    expect(
      snapResize(resizeRect(group, "s", 0, -120), "s", inside(still)).rect.h,
    ).toBe(178);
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

describe("cards following the padding and the gap", () => {
  const was = frame({});
  const to = (patch: Partial<Frame>, cards: Rect[], from = was) =>
    follow(cards, { ...from, ...size }, { ...from, ...patch, ...size });
  /** The same layout with x and y swapped, in a window turned the same way. */
  const turn = ({ x, y, w, h }: Rect) => rect(y, x, h, w);

  const row = [
    rect(12, 100, 100, 80),
    rect(124, 100, 200, 80),
    rect(336, 100, 50, 80),
  ];
  const free = rect(700, 400, 100, 100);

  it("the padding moves the cards at it and those a gap away, not the others", () => {
    expect(to({ padding: [12, 12, 12, 30] }, [...row, free])).toEqual([
      ...row.map((r) => ({ ...r, x: r.x + 18 })),
      free,
    ]);
    const off = { ...row[0], x: 13 };
    expect(to({ padding: [12, 12, 12, 30] }, [off])).toEqual([off]);
  });

  it("the gap spreads cards from the first one, at the padding or not", () => {
    const xs = (cards: Rect[]) => to({ gapX: 20 }, cards).map((r) => r.x);
    expect(xs([...row, free])).toEqual([12, 132, 352, 700]);
    expect(xs(row.map((r) => ({ ...r, x: r.x + 300 })))).toEqual([
      312, 432, 652,
    ]);
  });

  it("counts from the right for cards only at the right padding", () => {
    const right = row.map((r) => ({ ...r, x: r.x + 1428 - 386 }));
    const xs = (patch: Partial<Frame>) => to(patch, right).map((r) => r.x);
    expect(xs({ padding: [12, 30, 12, 12] })).toEqual(
      right.map((r) => r.x - 18),
    );
    expect(xs({ gapX: 20 })).toEqual([
      right[0].x - 16,
      right[1].x - 8,
      right[2].x,
    ]);
  });

  it("does the same vertically, only with the top, bottom and vertical gap", () => {
    const column = row.map(turn);
    const ys = (patch: Partial<Frame>, cards = column) =>
      to(patch, cards).map((r) => r.y);
    expect(ys({ padding: [30, 12, 12, 12] })).toEqual([30, 142, 354]);
    expect(ys({ gapY: 20 })).toEqual([12, 132, 352]);
    const bottom = column.map((r) => ({ ...r, y: r.y + 798 - 386 }));
    expect(ys({ padding: [12, 12, 30, 12] }, bottom)).toEqual(
      bottom.map((r) => r.y - 18),
    );
    expect(to({ padding: [12, 40, 12, 40], gapX: 30 }, column)).toEqual(column);
  });

  it("stretches cards that fill the frame, keeping every gap and alignment", () => {
    const full = [
      rect(12, 12, 286, 387),
      rect(310, 12, 642, 387),
      rect(964, 12, 464, 786),
      rect(12, 411, 940, 387),
    ];
    for (const patch of [
      { padding: [30, 40, 50, 60] },
      { gapX: 31, gapY: 0 },
      { padding: [0, 0, 0, 0], gapX: 5, gapY: 7 },
    ] as Partial<Frame>[]) {
      const f = { ...was, ...patch };
      const [a, b, c, d] = to(patch, full);
      const [top, right, bottom, left] = f.padding;
      expect([a.x, a.y, d.x]).toEqual([left, top, left]);
      expect([c.x + c.w, c.y + c.h]).toEqual([1440 - right, 810 - bottom]);
      expect(d.y + d.h).toBe(810 - bottom);
      expect(b.x - a.x - a.w).toBe(f.gapX);
      expect(c.x - b.x - b.w).toBe(f.gapX);
      expect(d.y - a.y - a.h).toBe(f.gapY);
      expect(d.x + d.w).toBe(b.x + b.w);
    }
  });

  it("moves a card lined up above or below with the one it is lined up with", () => {
    const left = [
      rect(264, 12, 240, 252),
      rect(516, 12, 240, 252),
      rect(12, 276, 492, 252),
      rect(516, 276, 240, 252),
    ];
    const xs = (cards: Rect[], patch: Partial<Frame>) =>
      to(patch, cards).map((r) => r.x);
    expect(xs(left, { padding: [12, 12, 12, 30] })).toEqual([
      282, 534, 30, 534,
    ]);
    const right = left.map((r) => ({ ...r, x: 1440 - r.x - r.w }));
    expect(xs(right, { padding: [12, 30, 12, 12] })).toEqual(
      right.map((r) => r.x - 18),
    );
    const under = [
      rect(12, 12, 240, 100),
      rect(264, 12, 492, 100),
      rect(516, 124, 240, 100),
    ];
    expect(xs(under, { gapX: 20 })).toEqual([12, 272, 524]);
  });

  it("stretches a row that doesn't fill the frame along with the one above that does", () => {
    const xs = [12, 488, 964];
    const cards = [
      ...xs.map((x) => rect(x, 12, 464, 252)),
      ...xs.slice(0, 2).map((x) => rect(x, 276, 464, 252)),
    ];
    const [a, b, , d, e] = to({ padding: [30, 30, 30, 30] }, cards);
    expect([d.x, d.w, e.x, e.w]).toEqual([a.x, a.w, b.x, b.w]);
  });

  it("leaves no card behind when the gap grows, then shrinks back later", () => {
    const cards = [
      rect(12, 12, 492, 252),
      rect(516, 12, 240, 252),
      rect(768, 12, 492, 54),
      rect(768, 78, 240, 156),
      rect(768, 246, 492, 120),
    ];
    const gap = { gapX: 24, gapY: 24 };
    const wide = to(gap, cards);
    expect(to({ gapX: 12, gapY: 12 }, wide, { ...was, ...gap })).toEqual(cards);
  });

  it("a card across a gap grows and shrinks with it, so columns stay lined up", () => {
    const cards = [
      rect(12, 12, 240, 100),
      rect(264, 12, 240, 100),
      rect(516, 12, 240, 100),
      rect(12, 124, 492, 100),
      rect(516, 124, 240, 100),
    ];
    const places = (gapX: number) =>
      to({ gapX }, cards).map(({ x, w }) => [x, w]);
    expect(places(36)).toEqual([
      [12, 240],
      [288, 240],
      [564, 240],
      [12, 516],
      [564, 240],
    ]);
    expect(places(0)).toEqual([
      [12, 240],
      [252, 240],
      [492, 240],
      [12, 480],
      [492, 240],
    ]);
  });

  it("keeps every gap when those of two rows are a few px apart", () => {
    const cards = [
      rect(12, 12, 240, 100),
      rect(264, 12, 240, 100),
      rect(12, 124, 245, 100),
      rect(269, 124, 235, 100),
    ];
    for (const gapX of [0, 5, 40]) {
      const [a, b, c, d] = to({ gapX }, cards);
      expect([b.x - a.x - a.w, d.x - c.x - c.w]).toEqual([gapX, gapX]);
      expect(b.x + b.w).toBe(d.x + d.w);
    }
  });

  it("keeps cards corner to corner apart", () => {
    const cards = [rect(264, 12, 492, 252), rect(12, 276, 240, 252)];
    expect(to({ padding: [30, 30, 30, 30] }, cards)).toEqual([
      rect(282, 30, 492, 252),
      rect(30, 294, 240, 252),
    ]);
  });

  it("never makes a card smaller than 24px", () => {
    const full = [rect(12, 12, 702, 100), rect(726, 12, 702, 100)];
    const squeezed = to({ padding: [12, 1000, 12, 1000], gapX: 50 }, full);
    expect(squeezed).toEqual([
      rect(1000, 12, 24, 100),
      rect(1074, 12, 24, 100),
    ]);
  });

  it("lets a card go out of the frame", () => {
    const right = rect(1328, 300, 100, 100);
    const [moved] = to({ padding: [12, 1530, 12, 12] }, [right]);
    expect(moved.x).toBe(-190);
  });

  it("changes nothing when the padding and the gap stay the same", () => {
    const cards = [...row, free, rect(12, 300, 1416, 60)];
    expect(to({}, cards)).toEqual(cards);
  });
});

describe("dragging the padding", () => {
  const pad: [number, number, number, number] = [24, 40, 0, 16];
  const at = (x: number, y: number) => paddingAt(x, y, pad, size);
  const none = { alt: false, shift: false, locked: false };

  it("finds the side under the pointer", () => {
    expect(at(700, 10)).toBe(0);
    expect(at(1420, 400)).toBe(1);
    expect(at(700, 805)).toBe(2);
    expect(at(10, 400)).toBe(3);
    expect(at(700, 400)).toBe(null);
  });

  it("grabs a thin or zero padding near its edge", () => {
    expect(at(700, 803)).toBe(2);
    expect(at(700, 802)).toBe(null);
  });

  it("takes the side closest to its edge where two meet", () => {
    expect(at(5, 20)).toBe(3);
    expect(at(14, 3)).toBe(0);
  });

  it("grows inward and stops at 0", () => {
    expect(dragPadding(pad, 3, 10, 0, none)).toEqual([24, 40, 0, 26]);
    expect(dragPadding(pad, 1, 10, 0, none)).toEqual([24, 30, 0, 16]);
    expect(dragPadding(pad, 0, 0, -30, none)).toEqual([0, 40, 0, 16]);
    expect(dragPadding(pad, 2, 0, -12, none)).toEqual([24, 40, 12, 16]);
    expect(dragPadding(pad, 3, 5000, 0, none)).toEqual([24, 40, 0, 1000]);
  });

  it("changes the opposite side with Alt, all four with Alt+Shift or the lock", () => {
    const alt = { ...none, alt: true };
    expect(dragPadding(pad, 3, 4, 0, alt)).toEqual([24, 20, 0, 20]);
    expect(dragPadding(pad, 3, 4, 0, { ...alt, shift: true })).toEqual([
      20, 20, 20, 20,
    ]);
    expect(dragPadding(pad, 3, 4, 0, { ...none, locked: true })).toEqual([
      20, 20, 20, 20,
    ]);
  });

  it("lists the sides that change", () => {
    expect(sidesOf(1, none)).toEqual([1]);
    expect(sidesOf(1, { ...none, alt: true })).toEqual([1, 3]);
    expect(sidesOf(2, { ...none, alt: true })).toEqual([2, 0]);
    expect(sidesOf(1, { ...none, shift: true })).toEqual([1]);
    expect(sidesOf(1, { ...none, alt: true, shift: true })).toEqual([
      0, 1, 2, 3,
    ]);
    expect(sidesOf(1, { ...none, locked: true })).toEqual([0, 1, 2, 3]);
  });

  it("moves in steps of 8 with Shift", () => {
    const shift = { ...none, shift: true };
    expect(dragPadding(pad, 3, 5, 0, shift)).toEqual([24, 40, 0, 24]);
    expect(dragPadding(pad, 3, 3, 0, shift)).toEqual([24, 40, 0, 16]);
  });
});

describe("align and distribute", () => {
  const cards = [rect(100, 40, 200, 100), rect(20, 300, 60, 50)];
  const wide: [number, number] = [0, 10000];

  it("lines cards up at a side or the middle of the box around them", () => {
    expect(align(cards, "x", "start", 10, wide).map((c) => c.x)).toEqual([
      20, 20,
    ]);
    expect(align(cards, "x", "end", 10, wide).map((c) => c.x)).toEqual([
      100, 240,
    ]);
    expect(align(cards, "x", "center", 10, wide).map((c) => c.x)).toEqual([
      60, 130,
    ]);
    expect(align(cards, "y", "end", 10, wide).map((c) => c.y)).toEqual([
      250, 300,
    ]);
  });

  it("puts cards that would pile up a gap apart, keeping their order", () => {
    // A row, the middle card highest: lined up at the left, it becomes a column from the top, left to right.
    const row = [
      rect(400, 60, 100, 50),
      rect(0, 80, 100, 70),
      rect(200, 20, 100, 40),
    ];
    expect(align(row, "x", "start", 10, wide)).toEqual([
      rect(0, 150, 100, 50),
      rect(0, 20, 100, 70),
      rect(0, 100, 100, 40),
    ]);
  });

  it("keeps cards beside one another in their order across the line", () => {
    // Lined up at the bottom, the wide one and the small one pile up. The tall one starts higher than the small one but lies to its right, and stays there.
    const mixed = [
      rect(100, 0, 300, 20),
      rect(200, 50, 100, 40),
      rect(340, 40, 100, 200),
    ];
    expect(align(mixed, "y", "end", 10, wide).map((c) => c.x)).toEqual([
      100, 410, 520,
    ]);
  });

  it("starts a line earlier rather than let it go past the room it has", () => {
    const mixed = [rect(100, 0, 300, 20), rect(200, 50, 100, 40)];
    expect(align(mixed, "y", "end", 10, [0, 450]).map((c) => c.x)).toEqual([
      40, 350,
    ]);
    // Too long to fit: from the start of the room.
    expect(align(mixed, "y", "end", 10, [20, 300]).map((c) => c.x)).toEqual([
      20, 330,
    ]);
  });

  it("keeps the first card and puts each next one a gap after the one before", () => {
    const row = [
      rect(500, 0, 100, 50),
      rect(10, 200, 80, 50),
      rect(300, 90, 40, 50),
    ];
    expect(distribute(row, "x", 16)).toEqual([
      rect(162, 0, 100, 50),
      rect(10, 200, 80, 50),
      rect(106, 90, 40, 50),
    ]);
    expect(distribute(row, "y", 10).map((c) => c.y)).toEqual([0, 120, 60]);
  });

  it("puts something at an end or the middle of a span", () => {
    expect(alignAt(100, "start", 20, 520)).toBe(20);
    expect(alignAt(100, "center", 20, 520)).toBe(220);
    expect(alignAt(100, "end", 20, 520)).toBe(420);
  });
});

describe("gaps on screen", () => {
  const card = (id: string, x: number, y: number, w: number, h: number) => ({
    id,
    ...rect(x, y, w, h),
  });
  const gaps = { gapX: 12, gapY: 12 };

  it("finds the gaps between cards beside each other, the gap apart", () => {
    const cards = [
      card("a", 100, 100, 200, 100),
      card("b", 312, 150, 100, 100),
      card("c", 100, 212, 150, 50),
      card("far", 600, 100, 100, 100),
      card("corner", 424, 262, 50, 50),
    ];
    expect(seamsOf(cards, gaps)).toEqual([
      { axis: "x", before: "a", after: "b", rect: rect(300, 150, 12, 50) },
      { axis: "y", before: "a", after: "c", rect: rect(100, 200, 150, 12) },
    ]);
  });

  it("its band goes on both ways until a card in its way, or the padding", () => {
    const gap = rect(300, 200, 12, 100);
    const span = (...cards: Rect[]) => bandSpan("x", gap, cards, [10, 790]);
    expect(span(rect(100, 200, 200, 100), rect(312, 200, 90, 100))).toEqual([
      10, 790,
    ]);
    // All the way across the gap: above and below. One that only ends in it lies on it.
    expect(span(rect(10, 10, 600, 90))).toEqual([100, 790]);
    expect(span(rect(10, 500, 600, 90), rect(100, 50, 205, 80))).toEqual([
      10, 500,
    ]);
    // Cards out in the padding: still all of the part between them.
    expect(bandSpan("x", gap, [], [250, 280])).toEqual([200, 300]);
  });

  it("a card closer than the gap lies on it, and doesn't cut its band", () => {
    const cards = [
      card("a", 100, 100, 200, 100),
      card("b", 50, 220, 300, 100),
      card("touching", 300, 100, 50, 100),
    ];
    const seams = seamsOf(cards.slice(0, 2), { gapX: 30, gapY: 30 });
    expect(seams).toEqual([
      { axis: "y", before: "a", after: "b", rect: rect(100, 200, 200, 30) },
    ]);
    const size = { W: 600, H: 500 };
    expect(
      bandOver(seams[0], cards.slice(0, 2), [10, 10, 10, 10], size),
    ).toEqual(rect(10, 200, 580, 30));
    // Farther apart than the gap: none. Touching: all of it is under the card.
    expect(seamsOf(cards.slice(0, 2), { gapX: 30, gapY: 19 })).toEqual([]);
    expect(
      seamsOf([cards[0], cards[2]], { gapX: 30, gapY: 30 })[0].rect,
    ).toEqual(rect(300, 100, 30, 100));
  });

  it("none when the gap is 0", () => {
    const cards = [card("a", 100, 100, 200, 100), card("b", 300, 100, 50, 50)];
    expect(seamsOf(cards, { gapX: 0, gapY: 12 })).toEqual([]);
  });

  it("finds the gap between two cards that touch, when it is 0", () => {
    const a = card("a", 100, 100, 200, 100);
    const b = card("b", 300, 150, 100, 100);
    expect(seamBetween(a, b, "x", 0)).toEqual({
      axis: "x",
      before: "a",
      after: "b",
      rect: rect(300, 150, 0, 50),
    });
    expect(seamBetween(b, a, "x", 0)).toBeNull();
  });

  it("a band over the gap between two cards goes from padding to padding", () => {
    const a = card("a", 16, 40, 100, 50);
    const b = card("b", 128, 40, 100, 50);
    const c = card("c", 16, 102, 100, 50);
    const size = { W: 400, H: 200 };
    const band = (p: typeof a, q: typeof a) =>
      bandOver(seamsOf([p, q], gaps)[0], [a, b, c], [16, 20, 24, 8], size);
    expect(band(a, b)).toEqual(rect(116, 16, 12, 160));
    expect(band(a, c)).toEqual(rect(8, 90, 372, 12));
  });

  it("finds the gap under the point", () => {
    const cards = [
      card("a", 100, 100, 200, 100),
      card("b", 312, 100, 100, 300),
      card("c", 100, 212, 200, 100),
    ];
    const place = {
      ...gaps,
      padding: [10, 10, 10, 10] as Four,
      W: 600,
      H: 500,
    };
    const at = (x: number, y: number) => {
      const seam = seamAt(x, y, cards, place);
      return seam && [seam.axis, seam.before, seam.after];
    };
    expect(at(305, 150)).toEqual(["x", "a", "b"]);
    expect(at(312, 150)).toBeNull();
    // Past its two cards, as far as the band goes.
    expect(at(305, 450)).toEqual(["x", "a", "b"]);
    expect(at(305, 495)).toBeNull();
    expect(at(200, 205)).toEqual(["y", "a", "c"]);
  });

  it("stays with the gap found before while the point is on its band", () => {
    const cards = [
      card("a", 100, 100, 200, 100),
      card("b", 312, 100, 200, 100),
      card("c", 100, 212, 200, 100),
      card("d", 312, 212, 200, 100),
    ];
    const place = {
      ...gaps,
      padding: [10, 10, 10, 10] as Four,
      W: 600,
      H: 500,
    };
    const top = seamAt(305, 150, cards, place)!;
    // Where the bands cross, beside the cards below, and past them.
    for (const y of [205, 250, 400])
      expect(seamAt(305, y, cards, place, top)).toEqual(top);
    expect(seamAt(200, 205, cards, place, top)?.axis).toBe("y");
  });

  it("dragging right or down widens the gap; Shift steps by 8; locked changes both", () => {
    const free = { shift: false, locked: false };
    expect(dragGap(gaps, "x", 5, free)).toEqual({ gapX: 17 });
    expect(dragGap(gaps, "y", -20, free)).toEqual({ gapY: 0 });
    expect(dragGap(gaps, "x", 7, { ...free, shift: true })).toEqual({
      gapX: 16,
    });
    expect(dragGap(gaps, "y", 3, { ...free, locked: true })).toEqual({
      gapX: 15,
      gapY: 15,
    });
  });
});
