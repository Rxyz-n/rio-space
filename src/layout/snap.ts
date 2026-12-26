import { MIN_PX } from "@/model/constants";
import type { Four, Frame, Rect, Size } from "@/model/types";
import type { Area } from "./follow";
import { bandSpan } from "./gap";
import type { Axis } from "./place";
import { KEYS } from "./place";

/** How close, in px, an edge or a center has to be to snap. */
const PULL = 12;

/** Where the frame is divided, and a Group; their edges, 0 and 1, are apart from these. */
const DIVISIONS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
const GROUP_DIVISIONS = [1 / 6, 1 / 3, 0.5, 2 / 3, 5 / 6];
/** Shortest side of a Group that is divided so, px. On a shorter one the lines are so close that a card would always stick to one: only the middle counts. */
const DIVIDED_PX = 36 * PULL;
const ANCHORS: Anchor[] = [0, 0.5, 1];

/** A line the card is aligned to, or the gap between it and a card next to it or the edge of the frame. */
export interface Guide {
  kind: "line" | "gap";
  rect: Rect;
  /** Whether it is in the Group being resized. */
  inside?: boolean;
}

export interface Snapped {
  rect: Rect;
  guides: Guide[];
}

/** What a card can snap to. */
export interface Surroundings {
  others: Rect[];
  /** The frame, or the Group they are in. */
  frame: Pick<Frame, "padding" | "gapX" | "gapY">;
  size: Size;
  inGroup?: boolean;
  /** What is in the Group being resized: its edges snap to that too. */
  contents?: Contents;
}

/** The cards in a Group before it is resized, and the place it gives them. */
export interface Contents {
  area: Area;
  /** What its borders and label take: top, right, bottom, left. */
  room: Four;
  /** Placed from its inner corner. `follows`: whether they go with its right or bottom edge; the others keep their place. */
  cards: { rect: Rect; follows: Record<Axis, boolean> }[];
}

/** The part of the card that snaps: its start, center or end. */
type Anchor = 0 | 0.5 | 1;
interface Target {
  anchor: Anchor;
  /** Where the anchor lands. */
  pos: number;
  guide: Guide;
}

/** Where the edges of a Group being resized leave the padding next to a card in it, or touch the card, or bring a card that follows them a gap away from one that doesn't. */
function contentTargets(
  axis: Axis,
  group: Rect,
  { area, room, cards }: Contents,
): Target[] {
  const [at, len, across, breadth] = KEYS[axis];
  /** The inside of the Group along an axis, on the page, and how much longer it is than before. */
  const span = (axis: Axis) => {
    const [at, len] = KEYS[axis];
    const [before, after, was] =
      axis === "x" ? [room[3], room[1], area.W] : [room[0], room[2], area.H];
    const start = group[at] + before;
    const end = group[at] + group[len] - after;
    return { start, end, grown: end - start - was };
  };
  const along = span(axis);
  const beside = span(axis === "x" ? "y" : "x");
  const placed = cards.map(({ rect, follows }) => {
    const start = along.start + rect[at] + (follows[axis] ? along.grown : 0);
    const from =
      beside.start +
      rect[across] +
      (follows[axis === "x" ? "y" : "x"] ? beside.grown : 0);
    return {
      follows: follows[axis],
      start,
      end: start + rect[len],
      from,
      to: from + rect[breadth],
    };
  });
  const rects = placed.map(
    ({ start, end, from, to }) =>
      ({
        [at]: start,
        [len]: end - start,
        [across]: from,
        [breadth]: to - from,
      }) as Record<keyof Rect, number>,
  );
  const still = placed.filter((c) => !c.follows);
  const going = placed.filter((c) => c.follows);
  const [top, right, bottom, left] = area.padding;
  const [before, after, gap] =
    axis === "x" ? [left, right, area.gapX] : [top, bottom, area.gapY];
  /** Where the bands over gaps end. */
  const ends: [number, number] =
    axis === "x"
      ? [beside.start + top, beside.end - bottom]
      : [beside.start + left, beside.end - right];

  /** The Group's edge goes where `start` and `end`, which it moves apart, are `space` apart. */
  const apart = (
    start: number,
    end: number,
    space: number,
    [from, to]: [number, number],
  ): Target[] => {
    const change = space - (end - start);
    const guide: Guide = {
      kind: space ? "gap" : "line",
      inside: true,
      rect: {
        ...group,
        [at]: start,
        [len]: space || 1,
        [across]: from,
        [breadth]: to - from,
      },
    };
    return [
      { anchor: 0, pos: group[at] - change, guide },
      { anchor: 1, pos: group[at] + group[len] + change, guide },
    ];
  };
  const whole: [number, number] = [beside.start, beside.end];
  return [
    ...[...new Set(still.map((c) => c.end))].flatMap((end) =>
      [...new Set([0, after])].flatMap((space) =>
        apart(end, along.end, space, whole),
      ),
    ),
    ...[...new Set(going.map((c) => c.start))].flatMap((start) =>
      [...new Set([0, before])].flatMap((space) =>
        apart(along.start, start, space, whole),
      ),
    ),
    ...still.flatMap((a) =>
      going.flatMap((b) => {
        const from = Math.max(a.from, b.from);
        const to = Math.min(a.to, b.to);
        if (from >= to) return [];
        const between = {
          [at]: a.end,
          [len]: gap,
          [across]: from,
          [breadth]: to - from,
        } as Record<keyof Rect, number>;
        const span = gap ? bandSpan(axis, between, rects, ends) : whole;
        return apart(a.end, b.start, gap, span);
      }),
    ),
  ];
}

/** Everything `card` can snap to along an axis, with the guide to show once it is there. */
function targets(
  axis: Axis,
  card: Rect,
  { others, frame, size, inGroup, contents }: Surroundings,
): Target[] {
  const [at, len, across, breadth] = KEYS[axis];
  const [top, right, bottom, left] = frame.padding;
  const [screen, height, before, after, gap] =
    axis === "x"
      ? [size.W, size.H, left, right, frame.gapX]
      : [size.H, size.W, top, bottom, frame.gapY];
  const cardEnd = card[across] + card[breadth];

  /** Shows its guide over [start, start + length] along the axis and [from, to] across it. */
  const target = (
    kind: Guide["kind"],
    anchor: Anchor,
    pos: number,
    [start, length]: [number, number],
    [from, to]: [number, number],
  ): Target => ({
    anchor,
    pos,
    guide: {
      kind,
      rect: {
        ...card,
        [at]: start,
        [len]: length,
        [across]: from,
        [breadth]: to - from,
      },
    },
  });
  const line = (anchor: Anchor, pos: number, across: [number, number]) =>
    target("line", anchor, pos, [pos, 1], across);
  /** All along the frame. */
  const whole: [number, number] = [0, Math.max(height, cardEnd)];
  /** Where the bands over gaps end. */
  const ends: [number, number] =
    axis === "x" ? [top, whole[1] - bottom] : [left, whole[1] - right];
  const frameLine = (anchor: Anchor, pos: number) => line(anchor, pos, whole);
  const divisions = !inGroup
    ? DIVISIONS
    : screen < DIVIDED_PX
      ? [0.5]
      : GROUP_DIVISIONS;

  return [
    frameLine(0, 0),
    ...(before ? [target("gap", 0, before, [0, before], whole)] : []),
    ...divisions.flatMap((part) =>
      ANCHORS.map((anchor) => frameLine(anchor, screen * part)),
    ),
    ...(after
      ? [target("gap", 1, screen - after, [screen - after, after], whole)]
      : []),
    frameLine(1, screen),
    ...(contents ? contentTargets(axis, card, contents) : []),
    ...others.flatMap((o): Target[] => {
      const start = o[at];
      const end = start + o[len];
      const otherEnd = o[across] + o[breadth];
      const cardLine = (anchor: Anchor, pos: number) =>
        line(anchor, pos, [
          Math.min(card[across], o[across]),
          Math.max(cardEnd, otherEnd),
        ]);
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
      const band = (anchor: Anchor, pos: number, gapStart: number) => {
        const between = {
          ...card,
          [at]: gapStart,
          [len]: gap,
          [across]: from,
          [breadth]: to - from,
        };
        const span = bandSpan(axis, between, others, ends);
        return target("gap", anchor, pos, [gapStart, gap], span);
      };
      return [
        ...lines,
        band(0, end + gap, end),
        band(1, start - gap, start - gap),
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
  const [at, , across, breadth] = KEYS[axis];
  const lines = new Map<number, Guide>();
  const gaps: Guide[] = [];
  for (const target of targets(axis, card, around)) {
    // Half a px off still counts: centers may fall between two px.
    if (
      !anchors.includes(target.anchor) ||
      Math.abs(offset(axis, card, target)) > 0.5
    )
      continue;
    const { guide } = target;
    const pos = guide.rect[at];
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
  const final = roundRect(rect);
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
