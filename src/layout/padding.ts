import type { Four, Size } from "@/model/types";
import { clamp } from "@/utils";

/** A side of the frame or a Group, as its place in the padding: top, right, bottom, left. */
export type Side = 0 | 1 | 2 | 3;

/** How close to an edge its padding can be grabbed, even when thinner, so a padding of 0 can be too. */
export const GRAB_PX = 8;
/** Largest padding, as the number field allows. */
export const MAX = 1000;
/** Shift moves the padding by this much. */
export const STEP = 8;

/** The side whose padding is under the point, in the px of the page or Group; the one closest to its edge where two meet. */
export function paddingAt(
  x: number,
  y: number,
  padding: Four,
  { W, H }: Size,
): Side | null {
  const away = [y, W - x, H - y, x];
  let found: Side | null = null;
  for (const side of [0, 1, 2, 3] as const) {
    const d = away[side];
    if (d < 0 || d >= Math.max(padding[side], GRAB_PX)) continue;
    if (found === null || d < away[found]) found = side;
  }
  return found;
}

export interface Keys {
  alt: boolean;
  shift: boolean;
  /** The padding lock of the panel: all four sides change together. */
  locked: boolean;
}

/** The sides that change when the edge of `side` is dragged. */
export function sidesOf(side: Side, { alt, shift, locked }: Keys): Side[] {
  if (locked || (alt && shift)) return [0, 1, 2, 3];
  return alt ? [side, ((side + 2) % 4) as Side] : [side];
}

/** Padding after dragging the edge of `side` by `dx`, `dy` from where it was at `start`; inward makes it grow. Alt: the opposite side too; Alt+Shift: all four; Shift alone: steps of 8px. */
export function dragPadding(
  start: Four,
  side: Side,
  dx: number,
  dy: number,
  keys: Keys,
): Four {
  const inward = [dy, -dx, -dy, dx][side];
  const step = keys.shift && !keys.alt ? STEP : 1;
  const n = clamp(Math.round((start[side] + inward) / step) * step, 0, MAX);
  const next: Four = [...start];
  for (const s of sidesOf(side, keys)) next[s] = n;
  return next;
}
