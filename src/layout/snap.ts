import { MIN_PX } from "@/model/constants";
import type { Frame, Rect, Size } from "@/model/types";
import { reachable } from "./place";

/** How close, in px, an edge or a center has to be to snap. */
const PULL = 12;

/** Where the frame is divided; its edges, 0 and 1, are apart from these. */
const DIVISIONS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
const ANCHORS: Anchor[] = [0, 0.5, 1];

/** A line the card is aligned to, or the gap between it and a card next to it or the edge of the frame. */
export interface Guide {
  kind: "line" | "gap";
  rect: Rect;
}

export interface Snapped {
  rect: Rect;
  guides: Guide[];
}

/** What a card can snap to. */
export interface Surroundings {
  others: Rect[];
  frame: Frame;
  size: Size;
}

/** The part of the card that snaps: its start, center or end. */
type Anchor = 0 | 0.5 | 1;
type Axis = "x" | "y";

/** Position and length along an axis, then across it. */
const KEYS = {
  x: ["x", "w", "y", "h"],
  y: ["y", "h", "x", "w"],
} as const;

interface Target {
  anchor: Anchor;
  /** Where the anchor lands. */
  pos: number;
  guide: Guide;
}

/** Everything `card` can snap to along an axis, with the guide to show once it is there. */
function targets(
  axis: Axis,
  card: Rect,
  { others, frame, size }: Surroundings,
): Target[] {
  const [at, len, across, breadth] = KEYS[axis];
  const [top, right, bottom, left] = frame.padding;
  const [screen, height, before, after, gap] =
    axis === "x"
      ? [size.W, size.H, left, right, frame.gapX]
      : [size.H, size.W, top, bottom, frame.gapY];
  const cardEnd = card[across] + card[breadth];

  const line = (anchor: Anchor, pos: number, from: number, to: number) => ({
    anchor,
    pos,
    guide: {
      kind: "line" as const,
      rect: {
        ...card,
        [at]: pos,
        [len]: 1,
        [across]: from,
        [breadth]: to - from,
      },
    },
  });
  /** All along the frame. */
  const whole: [number, number] = [0, Math.max(height, cardEnd)];
  const frameLine = (anchor: Anchor, pos: number) =>
    line(anchor, pos, ...whole);
  const band = (
    anchor: Anchor,
    pos: number,
    [start, length]: [number, number],
    [from, to]: [number, number],
  ) => ({
    anchor,
    pos,
    guide: {
      kind: "gap" as const,
      rect: {
        ...card,
        [at]: start,
        [len]: length,
        [across]: from,
        [breadth]: to - from,
      },
    },
  });

  return [
    frameLine(0, 0),
    ...(before ? [band(0, before, [0, before], whole)] : []),
    ...DIVISIONS.flatMap((part) =>
      ANCHORS.map((anchor) => frameLine(anchor, screen * part)),
    ),
    ...(after ? [band(1, screen - after, [screen - after, after], whole)] : []),
    frameLine(1, screen),
    ...others.flatMap((o): Target[] => {
      const start = o[at];
      const end = start + o[len];
      const otherEnd = o[across] + o[breadth];
      const cardLine = (anchor: Anchor, pos: number) =>
        line(
          anchor,
          pos,
          Math.min(card[across], o[across]),
          Math.max(cardEnd, otherEnd),
        );
      // Only cards next to each other have a gap between them. There the edges keep the gap rather than touch.
      const from = Math.max(card[across], o[across]);
      const to = Math.min(cardEnd, otherEnd);
      const touch = !gap || from >= to;
      const lines = [
        cardLine(0, start),
        ...(touch ? [cardLine(0, end)] : []),
        cardLine(0.5, (start + end) / 2),
        ...(touch ? [cardLine(1, start)] : []),
        cardLine(1, end),
      ];
      if (touch) return lines;
      return [
        ...lines,
        band(0, end + gap, [end, gap], [from, to]),
        band(1, start - gap, [start - gap, gap], [from, to]),
      ];
    }),
  ];
}

/** Distance from where the anchor is to where the target wants it. */
const offset = (axis: Axis, card: Rect, { anchor, pos }: Target) => {
  const [at, len] = KEYS[axis];
  return pos - (card[at] + card[len] * anchor);
};

/** How far to shift the card along an axis to reach the closest target; 0 if none is near. */
function pull(axis: Axis, card: Rect, anchors: Anchor[], around: Surroundings) {
  let best = 0;
  let bestDist = PULL;
  for (const target of targets(axis, card, around)) {
    const shift = offset(axis, card, target);
    if (!anchors.includes(target.anchor) || Math.abs(shift) >= bestDist)
      continue;
    best = shift;
    bestDist = Math.abs(shift);
  }
  return best;
}

/** The guides of every target the card is exactly on. Lines on the same spot become one. */
function guidesOf(
  axis: Axis,
  card: Rect,
  anchors: Anchor[],
  around: Surroundings,
): Guide[] {
  const [, , across, breadth] = KEYS[axis];
  const lines = new Map<number, Guide>();
  const gaps: Guide[] = [];
  for (const target of targets(axis, card, around)) {
    // Half a px off still counts: centers may fall between two px.
    if (
      !anchors.includes(target.anchor) ||
      Math.abs(offset(axis, card, target)) > 0.5
    )
      continue;
    const { guide, pos } = target;
    if (guide.kind === "gap") {
      gaps.push(guide);
      continue;
    }
    const same = lines.get(pos)?.rect ?? guide.rect;
    const from = Math.min(same[across], guide.rect[across]);
    const to = Math.max(
      same[across] + same[breadth],
      guide.rect[across] + guide.rect[breadth],
    );
    lines.set(pos, {
      kind: "line",
      rect: { ...guide.rect, [across]: from, [breadth]: to - from },
    });
  }
  return [...lines.values(), ...gaps];
}

/** Whole px, for sharp edges. Rounds edges rather than sizes, so an edge that isn't dragged stays still. */
function roundRect({ x, y, w, h }: Rect): Rect {
  const [left, top] = [Math.round(x), Math.round(y)];
  return {
    x: left,
    y: top,
    w: Math.round(x + w) - left,
    h: Math.round(y + h) - top,
  };
}

const finish = (
  rect: Rect,
  anchorsX: Anchor[],
  anchorsY: Anchor[],
  around: Surroundings,
): Snapped => {
  const final = reachable(roundRect(rect));
  return {
    rect: final,
    guides: [
      ...guidesOf("x", final, anchorsX, around),
      ...guidesOf("y", final, anchorsY, around),
    ],
  };
};

/** Moving: edges and center align with those of other cards and with the edges and quarters of the frame, or keep the gap to a card and the padding to the frame. */
export function snapMove(live: Rect, around: Surroundings): Snapped {
  const rect = {
    ...live,
    x: live.x + pull("x", live, ANCHORS, around),
    y: live.y + pull("y", live, ANCHORS, around),
  };
  return finish(rect, ANCHORS, ANCHORS, around);
}

/** "n", "se", "w"...: the edges being dragged. */
export type Handle = string;

/** Resizes in px; the opposite edge stays put. */
export function resizeRect(
  r: Rect,
  handle: Handle,
  dx: number,
  dy: number,
): Rect {
  let { x, y, w, h } = r;
  if (handle.includes("e")) w = Math.max(MIN_PX, w + dx);
  if (handle.includes("s")) h = Math.max(MIN_PX, h + dy);
  if (handle.includes("w")) {
    w = Math.max(MIN_PX, w - dx);
    x = r.x + r.w - w;
  }
  if (handle.includes("n")) {
    h = Math.max(MIN_PX, h - dy);
    y = r.y + r.h - h;
  }
  return { x, y, w, h };
}

/** Resizing: only the dragged edges snap. */
export function snapResize(
  live: Rect,
  handle: Handle,
  around: Surroundings,
): Snapped {
  const dragged = (start: string, end: string): Anchor[] =>
    handle.includes(start) ? [0] : handle.includes(end) ? [1] : [];
  const [xs, ys] = [dragged("w", "e"), dragged("n", "s")];
  const rect = resizeRect(
    live,
    handle,
    pull("x", live, xs, around),
    pull("y", live, ys, around),
  );
  return finish(rect, xs, ys, around);
}
