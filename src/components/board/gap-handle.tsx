import type { GapGrab } from "@/hooks/use-gap-drag";
import type { Seam } from "@/layout/gap";
import { bandOver, seamBetween, seamsOf } from "@/layout/gap";
import type { Place } from "@/model/group";
import type { Card, Rect, Size } from "@/model/types";
import { SpacingHandle } from "./spacing-handle";

interface Props {
  grab: GapGrab;
  cards: Card[];
  /** Where they are: the page or a Group. */
  place: Place;
  /** How large the page or Group is. */
  size: Size;
}

/** Where a gap grabbed is now: it stays beside the first of its cards, also at 0. */
function seamNow({ before, after, axis }: Seam, cards: Card[], place: Place) {
  const [a, b] = [before, after].map((id) => cards.find((c) => c.id === id));
  const gap = axis === "x" ? place.gapX : place.gapY;
  return a && b ? seamBetween(a, b, axis, gap) : null;
}

/** The bands to show for the gap under the pointer, in a page or Group as large as `size`: see `bandSpan`. While dragging, also for every gap that changes with it. */
export function gapBands(
  { seam, locked, dragging }: GapGrab,
  cards: Card[],
  place: Place,
  size: Size,
): Rect[] {
  const held = seamNow(seam, cards, place);
  const others = dragging
    ? seamsOf(cards, place).filter((s) => locked || s.axis === seam.axis)
    : [];
  return [...(held ? [held] : []), ...others].map((s) =>
    bandOver(s, cards, place.padding, size),
  );
}

/** A handle in the middle of the band over the gap under the pointer, with its name and number. */
export function GapHandle({
  grab: { seam, locked },
  cards,
  place,
  size,
}: Props) {
  // A gap between cards side by side stands upright, and is dragged sideways.
  const upright = seam.axis === "x";
  const n = upright ? place.gapX : place.gapY;
  const held = seamNow(seam, cards, place);
  const band = held && bandOver(held, cards, place.padding, size);

  const name = locked ? "gap" : `gap-${seam.axis}`;

  return (
    <div class="pointer-events-none absolute inset-0 z-2001 font-ui">
      {band && (
        <SpacingHandle
          at={{
            left: `${band.x + band.w / 2}px`,
            top: `${band.y + band.h / 2}px`,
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
