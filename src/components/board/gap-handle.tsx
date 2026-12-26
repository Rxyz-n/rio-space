import type { GapGrab } from "@/hooks/use-gap-drag";
import { bandSpan, seamBetween, seamsOf } from "@/layout/gap";
import type { Place } from "@/model/group";
import type { Card, Rect, Size } from "@/model/types";
import { SpacingHandle } from "./spacing-handle";

interface Props {
  grab: GapGrab;
  cards: Card[];
  /** Where they are: the page or a Group. */
  place: Place;
}

/** The bands to show for the gap under the pointer, in a page or Group as large as `size`: see `bandSpan`. While dragging, also for every gap that changes with it. */
export function gapBands(
  { seam, locked, dragging }: GapGrab,
  cards: Card[],
  place: Place,
  { W, H }: Size,
): Rect[] {
  const lit = dragging
    ? seamsOf(cards, place).filter((s) => locked || s.axis === seam.axis)
    : [seam];
  const [top, right, bottom, left] = place.padding;
  return lit.map(({ axis, rect }) => {
    const ends: [number, number] =
      axis === "x" ? [top, H - bottom] : [left, W - right];
    const [from, to] = bandSpan(axis, rect, cards, ends);
    return axis === "x"
      ? { ...rect, y: from, h: to - from }
      : { ...rect, x: from, w: to - from };
  });
}

/** A handle in the middle of the gap under the pointer, with its name and number. */
export function GapHandle({ grab: { seam, locked }, cards, place }: Props) {
  // A gap between cards side by side stands upright, and is dragged sideways.
  const upright = seam.axis === "x";
  const n = upright ? place.gapX : place.gapY;
  // Where the gap grabbed is now: the cards on both sides move with it. At 0 they touch, and the handle stays between them.
  const [a, b] = [seam.before, seam.after].map((id) =>
    cards.find((c) => c.id === id),
  );
  const held = a && b ? seamBetween(a, b, seam.axis, n) : null;

  const name = locked ? "gap" : `gap-${seam.axis}`;

  return (
    <div class="pointer-events-none absolute inset-0 z-2001 font-ui">
      {held && (
        <SpacingHandle
          at={{
            left: `${held.rect.x + held.rect.w / 2}px`,
            top: `${held.rect.y + held.rect.h / 2}px`,
          }}
          upright={upright}
          label={upright ? "right" : "below"}
        >
          {name} {n}
        </SpacingHandle>
      )}
    </div>
  );
}
