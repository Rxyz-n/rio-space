import type { Four, Frame, Rect, Size } from "@/model/types";
import { clamp } from "@/utils";
import { MAX, STEP } from "./padding";
import type { Axis } from "./place";
import { KEYS, rectAlong } from "./place";

/** The gap between two cards beside each other: `before` is left of or above `after`. `axis` x: side by side, the gap upright between them; y: one above the other. */
export interface Seam {
  axis: Axis;
  before: string;
  after: string;
  rect: Rect;
}

type Gaps = Pick<Frame, "gapX" | "gapY">;

type Placed = Rect & { id: string };

/** The gap between `a` and `b` when `b` is beside `a`, after it along `axis`: `gap` wide from `a` on, so `b` may lie on it or be farther away. */
export function seamBetween(
  a: Placed,
  b: Placed,
  axis: Axis,
  gap: number,
): Seam | null {
  const [at, len, across, breadth] = KEYS[axis];
  const end = a[at] + a[len];
  const from = Math.max(a[across], b[across]);
  const to = Math.min(a[across] + a[breadth], b[across] + b[breadth]);
  if (b[at] < end || from >= to) return null;
  const rect = rectAlong(axis, end, gap, [from, to]);
  return { axis, before: a.id, after: b.id, rect };
}

/** Every gap on screen: between two cards beside each other, the frame's gap apart or closer, down to touching, so that one lies on it. A gap of 0 has no room to show. */
export function seamsOf(cards: Placed[], gaps: Gaps): Seam[] {
  const seams: Seam[] = [];
  for (const axis of ["x", "y"] as const) {
    const gap = axis === "x" ? gaps.gapX : gaps.gapY;
    if (!gap) continue;
    const [at, len] = KEYS[axis];
    for (const a of cards) {
      for (const b of cards) {
        if (b[at] > a[at] + a[len] + gap) continue;
        const seam = seamBetween(a, b, axis, gap);
        if (seam) seams.push(seam);
      }
    }
  }
  return seams;
}

/** From where to where the band over a gap goes, across `axis`: from the part between its two cards on both ways, until a card all the way across it or `ends`, where the padding starts. A card on only a part of its width lies on it. */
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
    if (c[at] > gap[at] || c[at] + c[len] < gap[at] + gap[len]) continue;
    const cardEnd = c[across] + c[breadth];
    if (c[across] < start) from = Math.max(from, Math.min(cardEnd, start));
    if (cardEnd > end) to = Math.min(to, Math.max(c[across], end));
  }
  return [from, to];
}

/** The whole band over a gap, in a page or Group as large as `size`: see `bandSpan`. Its own two cards are never in its way. */
export function bandOver(
  { axis, before, after, rect }: Seam,
  cards: Placed[],
  padding: Four,
  { W, H }: Size,
): Rect {
  const [at, len] = KEYS[axis];
  const [top, right, bottom, left] = padding;
  const ends: [number, number] =
    axis === "x" ? [top, H - bottom] : [left, W - right];
  const others = cards.filter((c) => c.id !== before && c.id !== after);
  const span = bandSpan(axis, rect, others, ends);
  return rectAlong(axis, rect[at], rect[len], span);
}

/** The gap whose band is under the point, in the px of the page or Group the cards are in. `last`, the one found before, for as long as the point is on its band, also where another crosses it. */
export function seamAt(
  x: number,
  y: number,
  cards: Placed[],
  place: Gaps & Size & Pick<Frame, "padding">,
  last?: Seam,
): Seam | null {
  const under = seamsOf(cards, place).filter((s) => {
    const r = bandOver(s, cards, place.padding, place);
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  });
  return under.find((s) => last && sameSeam(s, last)) ?? under[0] ?? null;
}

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
