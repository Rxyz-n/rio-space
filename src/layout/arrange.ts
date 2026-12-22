import type { Align, Rect } from "@/model/types";
import type { Axis } from "./place";
import { boundsOf, overlaps } from "./place";

const sides = { x: "w", y: "h" } as const;
const other = (axis: Axis): Axis => (axis === "x" ? "y" : "x");

/** Where something `length` long starts, put at one end or the middle between `start` and `end`. */
export const alignAt = (
  length: number,
  to: Align,
  start: number,
  end: number,
) =>
  to === "start"
    ? start
    : to === "end"
      ? end - length
      : start + Math.round((end - start - length) / 2);

/** Puts cards in one line along an axis, in that order, each a gap after the one before. */
function line(cards: Rect[], axis: Axis, gap: number, start: number) {
  let at = start;
  return cards.map((c) => {
    const placed = { ...c, [axis]: at };
    at += c[sides[axis]] + gap;
    return placed;
  });
}

/** Sorts along an axis, then across it. Returns the indexes. */
const orderAlong = (cards: Rect[], axis: Axis) =>
  cards
    .map((_, i) => i)
    .sort(
      (i, j) =>
        cards[i][axis] - cards[j][axis] ||
        cards[i][other(axis)] - cards[j][other(axis)],
    );

/**
 * Order for putting cards in a line across `axis`, once they are lined up on it. Returns the indexes.
 * Cards that come one after another along it keep that order; cards beside one another there, sharing some of it, go by their place across it.
 */
function lineOrder(cards: Rect[], axis: Axis) {
  const len = sides[axis];
  const across = other(axis);
  const runs: number[][] = [];
  let end = Number.NEGATIVE_INFINITY;
  for (const i of orderAlong(cards, axis)) {
    const c = cards[i];
    if (c[axis] < end) runs.at(-1)!.push(i);
    else runs.push([i]);
    end = Math.max(end, c[axis] + c[len]);
  }
  return runs.flatMap((run) =>
    run.sort(
      (i, j) =>
        cards[i][across] - cards[j][across] || cards[i][axis] - cards[j][axis],
    ),
  );
}

/** Puts them back in their first order. */
const unsort = (placed: Rect[], order: number[]) => {
  const out: Rect[] = [];
  order.forEach((i, k) => {
    out[i] = placed[k];
  });
  return out;
};

/**
 * Lines cards up at one side, or the middle, of the box around them. Returns new places, in the same order.
 * Cards that would end up on one another go a gap apart across the axis instead, from the box's edge, in the order of `lineOrder`:
 * a row lined up at the left becomes a column. A line that would go past the end of `room`, the span across the axis cards may take, starts earlier, but not before its start.
 */
export function align(
  cards: Rect[],
  axis: Axis,
  to: Align,
  gap: number,
  room: [number, number],
) {
  const len = sides[axis];
  const box = boundsOf(cards);
  const lined = cards.map((c) => ({
    ...c,
    [axis]: alignAt(c[len], to, box[axis], box[axis] + box[len]),
  }));
  const piled = lined.some((a, i) =>
    lined.slice(i + 1).some((b) => overlaps(a, b)),
  );
  if (!piled) return lined;
  const order = lineOrder(cards, axis);
  const across = other(axis);
  const length =
    cards.reduce((n, c) => n + c[sides[across]], 0) + gap * (cards.length - 1);
  const start = Math.min(box[across], Math.max(room[0], room[1] - length));
  return unsort(
    line(
      order.map((i) => lined[i]),
      across,
      gap,
      start,
    ),
    order,
  );
}

/** Puts cards in one line along an axis, each a gap after the one before; the first stays. Returns new places, in the same order. */
export function distribute(cards: Rect[], axis: Axis, gap: number): Rect[] {
  const order = orderAlong(cards, axis);
  const first = cards[order[0]][axis];
  return unsort(
    line(
      order.map((i) => cards[i]),
      axis,
      gap,
      first,
    ),
    order,
  );
}
