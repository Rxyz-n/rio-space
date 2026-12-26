import { useState } from "preact/hooks";

import type { Side } from "@/layout/padding";
import { dragPadding, paddingAt, sidesOf } from "@/layout/padding";
import type { Place } from "@/model/group";
import { loadUi, saveUi } from "@/services/platform";
import { getPage } from "@/store";
import { setSpacing } from "@/store/actions";
import type { Spot } from "./use-spacing-drag";
import { useSpacingDrag } from "./use-spacing-drag";

const lockKey = ({ group }: Place) => `paddingLocked.${group ?? getPage()}`;
/** Whether the panel shows the padding as locked: see LockRow. */
const isLocked = (place: Place) =>
  place.padding.every((n) => n === place.padding[0]) &&
  loadUi(lockKey(place), true);

export interface Grab {
  /** What the padding is of, as it was when grabbed. */
  place: Place;
  side: Side;
  /** Every side that changes with it: all four when locked, two with Alt. */
  sides: Side[];
  /** Middle of the part of the side on screen, in px of the page or Group: where the handle goes. */
  mid: number;
  dragging: boolean;
}

/** The padding band under the pointer in edit mode, and dragging it. A card or the scrollbar under the pointer comes first. */
export function usePaddingDrag(
  spotAt: (e: PointerEvent) => Spot | null,
  editing: boolean,
  onSelect: (group: string | null) => void,
) {
  const start = useSpacingDrag();
  const [grab, setGrab] = useState<Grab | null>(null);

  function grabAt(e: PointerEvent): Grab | null {
    const spot = spotAt(e);
    if (!spot) return null;
    const { place, x, y } = spot;
    const side = paddingAt(x, y, place.padding, place);
    if (side === null) return null;
    // The part of the side the scroller shows, inside the frame's border.
    const box = e.currentTarget as HTMLElement;
    const view = (box.parentElement as HTMLElement).getBoundingClientRect();
    const [from, size, start, end] =
      side % 2
        ? [e.clientY - y, place.H, view.top, view.bottom]
        : [e.clientX - x, place.W, view.left, view.right];
    const mid = (Math.max(from, start) + Math.min(from + size, end)) / 2 - from;
    const locked = isLocked(place);
    const sides = sidesOf(side, { alt: e.altKey, shift: e.shiftKey, locked });
    return { place, side, sides, mid, dragging: false };
  }

  function onPointerMove(e: PointerEvent) {
    if (grab?.dragging) return;
    // A button held down: another drag, like a box being drawn, is going on.
    const next = editing && !e.buttons ? grabAt(e) : null;
    if (
      next?.place.group !== grab?.place.group ||
      next?.side !== grab?.side ||
      next?.sides.length !== grab?.sides.length
    )
      setGrab(next);
  }

  /** Whether the press was on a padding band, which then takes it. */
  function onPointerDown(e: PointerEvent): boolean {
    const found = editing ? grabAt(e) : null;
    if (!found) return false;
    const { group, padding } = found.place;
    // The panel shows the numbers as they change.
    onSelect(group);
    start(e, () => {
      const locked = isLocked(found.place);
      // Or all four would lock by themselves when they become the same.
      if (!locked) saveUi(lockKey(found.place), false);
      setGrab({ ...found, dragging: true });
      return {
        onMove(ev) {
          const keys = { alt: ev.altKey, shift: ev.shiftKey, locked };
          const dx = ev.clientX - e.clientX;
          const dy = ev.clientY - e.clientY;
          setSpacing(
            { padding: dragPadding(padding, found.side, dx, dy, keys) },
            `padding.${found.side}`,
            group,
          );
          setGrab({
            ...found,
            sides: sidesOf(found.side, keys),
            dragging: true,
          });
        },
        onEnd() {
          setGrab(null);
        },
      };
    });
    return true;
  }

  return {
    grab: editing ? grab : null,
    onPointerMove,
    onPointerLeave() {
      if (!grab?.dragging) setGrab(null);
    },
    onPointerDown,
  };
}
