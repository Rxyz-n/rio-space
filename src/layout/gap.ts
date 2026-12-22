import type { Frame, Rect } from "@/model/types";
import { clamp } from "@/utils";
import { MAX, STEP } from "./padding";

/** x: cards side by side, the gap upright between them; y: one above the other. */
export type Axis = "x" | "y";

/** The gap between two cards beside each other: `before` is left of or above `after`. */
export interface Seam {
  axis: Axis;
  before: string;
  after: string;
  rect: Rect;
}

type Gaps = Pick<Frame, "gapX" | "gapY">;

/** Position and length along an axis, then across it. */
const KEYS = {
  x: ["x", "w", "y", "h"],
  y: ["y", "h", "x", "w"],
} as const;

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

/** The gap under the point, in the frame's px. */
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
): Gaps {
  const key = axis === "x" ? "gapX" : "gapY";
  const step = shift ? STEP : 1;
  const n = clamp(Math.round((start[key] + d) / step) * step, 0, MAX);
  return locked ? { gapX: n, gapY: n } : { ...start, [key]: n };
}
