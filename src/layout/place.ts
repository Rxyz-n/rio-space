import type { Frame, Rect, Size } from "@/model/types";

/** x: across the screen; y: down it. */
export type Axis = "x" | "y";

/** Position and length along an axis, then across it. */
export const KEYS = {
  x: ["x", "w", "y", "h"],
  y: ["y", "h", "x", "w"],
} as const;

/** The rect from `start` on along an axis, `length` long, and between `from` and `to` across it. */
export const rectAlong = (
  axis: Axis,
  start: number,
  length: number,
  [from, to]: [number, number],
): Rect =>
  axis === "x"
    ? { x: start, y: from, w: length, h: to - from }
    : { x: from, y: start, w: to - from, h: length };

export const rectOf = ({ x, y, w, h }: Rect): Rect => ({ x, y, w, h });

export const sameRect = (a: Rect, b: Rect) =>
  a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Whether `inner` lies in `outer`, up to its edges. */
export const contains = (outer: Rect, inner: Rect) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.w <= outer.x + outer.w &&
  inner.y + inner.h <= outer.y + outer.h;

/** The smallest box around them all. */
export function boundsOf(rects: Rect[]): Rect {
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return {
    x,
    y,
    w: Math.max(...rects.map((r) => r.x + r.w)) - x,
    h: Math.max(...rects.map((r) => r.y + r.h)) - y,
  };
}

/** Size of the scrollable area: the window, or up to the farthest card and the padding after it. */
export function scrollSize(cards: Rect[], frame: Frame, { W, H }: Size): Size {
  const [, right, bottom] = frame.padding;
  const x = Math.max(...cards.map((c) => c.x + c.w), 0);
  const y = Math.max(...cards.map((c) => c.y + c.h), 0);
  return { W: x > W ? x + right : W, H: y > H ? y + bottom : H };
}

/** First place, row by row, where a new card fits between the others: inside the padding, a gap away from them, below them all if needed. A frame that clips puts it at the top left corner instead. */
export function freeSpot(
  { w, h }: Pick<Rect, "w" | "h">,
  cards: Rect[],
  {
    padding,
    gapX,
    gapY,
    overflow,
  }: Pick<Frame, "padding" | "gapX" | "gapY" | "overflow">,
  { W, H }: Size,
): Rect {
  const [top, right, bottom, left] = padding;
  const ascending = (a: number, b: number) => a - b;
  const xs = cards
    .map((c) => c.x + c.w + gapX)
    .filter((x) => x > left && x + w <= W - right)
    .sort(ascending);
  const ys = cards
    .map((c) => c.y + c.h + gapY)
    .filter((y) => y > top)
    .sort(ascending);
  const taken = cards.map((c) => ({
    x: c.x - gapX,
    y: c.y - gapY,
    w: c.w + 2 * gapX,
    h: c.h + 2 * gapY,
  }));
  for (const y of [top, ...ys]) {
    if (overflow === "clip" && y + h > H - bottom) break;
    for (const x of [left, ...xs]) {
      const spot = { x, y, w, h };
      if (!taken.some((t) => overlaps(spot, t))) return spot;
    }
  }
  // Clipped, or not reached: the last row is below every card.
  return { x: left, y: overflow === "clip" ? top : (ys.at(-1) ?? top), w, h };
}
