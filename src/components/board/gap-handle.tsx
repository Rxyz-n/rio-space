import type { GapGrab } from "@/hooks/use-gap-drag";
import { seamBetween, seamsOf } from "@/layout/gap";
import type { Card, Frame } from "@/model/types";
import { px } from "@/utils/style";
import { SpacingHandle } from "./spacing-handle";

interface Props {
  grab: GapGrab;
  cards: Card[];
  frame: Frame;
}

/** The gap under the pointer, colored like the padding, with a handle in its middle and its name and number. While dragging, every gap that changes with it. */
export function GapHandle({
  grab: { seam, locked, dragging },
  cards,
  frame,
}: Props) {
  const seams = seamsOf(cards, frame);
  const lit = dragging
    ? seams.filter((s) => locked || s.axis === seam.axis)
    : [seam];
  // A gap between cards side by side stands upright, and is dragged sideways.
  const upright = seam.axis === "x";
  const n = upright ? frame.gapX : frame.gapY;
  // Where the gap grabbed is now: the cards on both sides move with it. At 0 they touch, and the handle stays between them.
  const [a, b] = [seam.before, seam.after].map((id) =>
    cards.find((c) => c.id === id),
  );
  const held = a && b ? seamBetween(a, b, seam.axis, n) : null;

  const name = locked ? "gap" : `gap-${seam.axis}`;

  return (
    <div class="pointer-events-none absolute inset-0 z-2001 font-ui">
      {lit.map((s) => (
        <div
          key={`${s.axis}-${s.before}-${s.after}`}
          class="absolute bg-guide/45"
          style={px(s.rect)}
        />
      ))}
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
