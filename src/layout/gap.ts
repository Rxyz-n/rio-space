import type { Frame, Rect } from "@/model/types";
import { clamp } from "@/utils";
import { MAX, STEP } from "./padding";
import type { Axis } from "./place";
import { KEYS } from "./place";

/** The gap between two cards beside each other: `before` is left of or above `after`. `axis` x: side by side, the gap upright between them; y: one above the other. */
export interface Seam {
  axis: Axis;
  before: string;
  after: string;
  rect: Rect;
}

type Gaps = Pick<Frame, "gapX" | "gapY">;

type Placed = Rect & { id: string };

/** The gap between `a` and `b` when `b` is beside `a`, exactly `gap` after it along `axis`. */
export function seamBetween(
  a: Placed,
  b: Placed,
  axis: Axis,
  gap: number,
): Seam | null {
  const [at, len, across, breadth] = KEYS[axis];
  const from = Math.max(a[across], b[across]);
  const to = Math.min(a[across] + a[breadth], b[across] + b[breadth]);
  if (b[at] !== a[at] + a[len] + gap || from >= to) return null;
  const rect = {
    [at]: a[at] + a[len],
    [len]: gap,
    [across]: from,
    [breadth]: to - from,
  } as Record<keyof Rect, number>;
  return { axis, before: a.id, after: b.id, rect };
}

/** Every gap on screen: between two cards beside each other, exactly the frame's gap apart. A gap of 0 has no room to show. */
export function seamsOf(cards: Placed[], gaps: Gaps): Seam[] {
  const seams: Seam[] = [];
  for (const axis of ["x", "y"] as const) {
    const gap = axis === "x" ? gaps.gapX : gaps.gapY;
    if (!gap) continue;
    for (const a of cards) {
      for (const b of cards) {
        const seam = seamBetween(a, b, axis, gap);
        if (seam) seams.push(seam);
      }
    }
  }
  return seams;
}

/** From where to where the band over a gap goes, across `axis`: from the part between its two cards on both ways, until a card in its way or `ends`, where the padding starts. */
export function bandSpan(
  axis: Axis,
  gap: Rect,
  cards: Rect[],
  ends: [number, number],
): [number, number] {
  const [at, len, across, breadth] = KEYS[axis];
  const start = gap[across];
  const end = start + gap[breadth];
  let from = Math.min(ends[0], start);
  let to = Math.max(ends[1], end);
  for (const c of cards) {
    if (c[at] >= gap[at] + gap[len] || c[at] + c[len] <= gap[at]) continue;
    const cardEnd = c[across] + c[breadth];
    if (c[across] < start) from = Math.max(from, Math.min(cardEnd, start));
    if (cardEnd > end) to = Math.min(to, Math.max(c[across], end));
  }
  return [from, to];
}

/** The gap under the point, in the px of the page or Group the cards are in. */
export const seamAt = (x: number, y: number, seams: Seam[]) =>
  seams.find(
    ({ rect: r }) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h,
  ) ?? null;

export const sameSeam = (a: Seam, b: Seam) =>
  a.axis === b.axis && a.before === b.before && a.after === b.after;

/** Gaps after dragging one along `axis` by `d` from what they were at `start`; right or down makes it grow. Shift: steps of 8px. Locked: both change together. */
export function dragGap(
  start: Gaps,
  axis: Axis,
  d: number,
  { shift, locked }: { shift: boolean; locked: boolean },
): Partial<Gaps> {
  const key = axis === "x" ? "gapX" : "gapY";
  const step = shift ? STEP : 1;
  const n = clamp(Math.round((start[key] + d) / step) * step, 0, MAX);
  return locked ? { gapX: n, gapY: n } : { [key]: n };
}
