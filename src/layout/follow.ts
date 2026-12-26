import { MIN_PX } from "@/model/constants";
import type { Frame, Rect, Size } from "@/model/types";

/** Where cards are placed: its size, and the padding and gaps they keep there. */
export interface Area extends Size, Pick<Frame, "padding" | "gapX" | "gapY"> {}

/** A card along one axis, and the room it takes across it. */
interface Span {
  start: number;
  end: number;
  from: number;
  to: number;
}

/** Where the padding ends at both sides of the area, and the gap, along one axis. */
interface Spacing {
  start: number;
  end: number;
  gap: number;
}

/** Splits cards into groups in which each one is linked to another. */
function groupsOf(cards: Span[], linked: (a: Span, b: Span) => boolean) {
  const left = new Set(cards);
  const groups: Span[][] = [];
  for (const first of cards) {
    if (!left.delete(first)) continue;
    const group = [first];
    // Also goes over the cards added on the way.
    for (const a of group) {
      for (const b of left) {
        if (!linked(a, b) && !linked(b, a)) continue;
        left.delete(b);
        group.push(b);
      }
    }
    groups.push(group);
  }
  return groups;
}

/** The same card seen from the other end of the axis. */
const flip = (c: Span): Span => ({ ...c, start: -c.end, end: -c.start });

/** New places along one axis, in the order of `cards`. `gapAcross`: the gap along the other axis, before the change. */
function followAxis(
  cards: Span[],
  was: Spacing,
  now: Spacing,
  gapAcross: number,
  stretches: boolean,
): Span[] {
  // Corner to corner counts too, or the two could end up on top of each other.
  const isBefore = (a: Span, b: Span) =>
    b.start === a.end + was.gap &&
    a.from <= b.to + gapAcross &&
    b.from <= a.to + gapAcross;
  const stacked = (a: Span, b: Span) =>
    b.from === a.to + gapAcross || a.from === b.to + gapAcross;
  const sameStart = (a: Span, b: Span) => a.start === b.start && stacked(a, b);
  const sameEnd = (a: Span, b: Span) => a.end === b.end && stacked(a, b);

  /** Moves a group, and widens or narrows the gaps in it. Each gap runs across the whole group: a card over one changes size with it, so cards that line up still do. */
  const spread = (group: Span[], shift: number) => {
    const ends = group
      .filter((a) => group.some((b) => isBefore(a, b)))
      .map((a) => a.end)
      .sort((a, b) => a - b);
    // Where each gap starts. Those that overlap, in different rows, count as one.
    const gaps: number[] = [];
    for (const end of ends) {
      const last = gaps.at(-1) ?? -Infinity;
      if (end > last && end >= last + was.gap) gaps.push(end);
    }
    const grow = now.gap - was.gap;
    return group.map((c) => {
      const before = gaps.filter((g) => g + was.gap <= c.start).length;
      const inside = gaps.filter(
        (g) => g + was.gap > c.start && g + was.gap <= c.end && g < c.end,
      ).length;
      const start = c.start + shift + before * grow;
      const length = Math.max(MIN_PX, c.end - c.start + inside * grow);
      return { ...c, start, end: start + length };
    });
  };

  /** Stretches a group from one side of the area to the other. */
  const stretch = (group: Span[]) => {
    // Every card counts with the gap after it, so cards that line up still do.
    const scale = Math.max(
      (now.end + now.gap - now.start) / (was.end + was.gap - was.start),
      // Too little room: the group goes past the end rather than have a card too small.
      ...group.map((c) => (MIN_PX + now.gap) / (c.end - c.start + was.gap)),
    );
    const place = (at: number) =>
      Math.round(now.start + (at - was.start) * scale);
    return group.map((c) => ({
      ...c,
      start: place(c.start),
      end: place(c.end + was.gap) - now.gap,
    }));
  };

  const follows = (group: Span[]) => {
    const atStart = group.some((c) => c.start === was.start);
    const atEnd = group.some((c) => c.end === was.end);
    if (stretches && atStart && atEnd && was.end > was.start)
      return stretch(group);
    if (atEnd && !atStart)
      return spread(group.map(flip), was.end - now.end).map(flip);
    return spread(group, atStart ? now.start - was.start : 0);
  };

  const moved = new Map<Span, Span>();
  const linked = (a: Span, b: Span) =>
    isBefore(a, b) || sameStart(a, b) || sameEnd(a, b);
  for (const group of groupsOf(cards, linked)) {
    const places = follows(group);
    group.forEach((c, i) => {
      moved.set(c, places[i]);
    });
  }
  return cards.map((c) => moved.get(c)!);
}

/**
 * New places of the cards, in the same order, after the size, padding or gap of the page or Group they are in changed.
 * Cards exactly at the padding, or a gap away from one another, stay so, and those a gap above or below
 * one another with edges lined up move together; the others don't move.
 * Cards keep their size, unless they lie across a gap, or together they fill the area from one side to the other.
 * Without `stretches`, those that fill it keep their size too, and count from the left or the top.
 */
export function follow(
  cards: Rect[],
  was: Area,
  now: Area,
  stretches = true,
): Rect[] {
  const alongX = ({ W, padding, gapX }: Area): Spacing => ({
    start: padding[3],
    end: W - padding[1],
    gap: gapX,
  });
  const alongY = ({ H, padding, gapY }: Area): Spacing => ({
    start: padding[0],
    end: H - padding[2],
    gap: gapY,
  });
  const xs = followAxis(
    cards.map((c) => ({
      start: c.x,
      end: c.x + c.w,
      from: c.y,
      to: c.y + c.h,
    })),
    alongX(was),
    alongX(now),
    was.gapY,
    stretches,
  );
  const ys = followAxis(
    cards.map((c) => ({
      start: c.y,
      end: c.y + c.h,
      from: c.x,
      to: c.x + c.w,
    })),
    alongY(was),
    alongY(now),
    was.gapX,
    stretches,
  );
  return xs.map((x, i) => ({
    x: x.start,
    y: ys[i].start,
    w: x.end - x.start,
    h: ys[i].end - ys[i].start,
  }));
}
