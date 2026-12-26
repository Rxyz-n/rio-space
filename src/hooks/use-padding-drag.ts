import type { Side } from "@/layout/padding";
import { dragPadding, paddingAt, sidesOf } from "@/layout/padding";
import { setSpacing } from "@/store/actions";
import type { Grabbed, Spot } from "./use-spacing-drag";
import { isLocked, useGrab } from "./use-spacing-drag";

export interface Grab extends Grabbed {
  side: Side;
  /** Every side that changes with it: all four when locked, two with Alt. */
  sides: Side[];
  /** Middle of the part of the side on screen, in px of the page or Group: where the handle goes. */
  mid: number;
}

/** The padding band under the pointer in edit mode, and dragging it. A card or the scrollbar under the pointer comes first. */
export const usePaddingDrag = (
  spotAt: (e: PointerEvent) => Spot | null,
  editing: boolean,
  onSelect: (group: string | null) => void,
) =>
  useGrab<Grab>({
    of: "padding",
    editing,
    onSelect,
    grabAt(e) {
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
      const mid =
        (Math.max(from, start) + Math.min(from + size, end)) / 2 - from;
      const locked = isLocked("padding", place);
      const sides = sidesOf(side, { alt: e.altKey, shift: e.shiftKey, locked });
      return { place, side, sides, mid, locked, dragging: false };
    },
    same: (a, b) =>
      a.place.group === b.place.group &&
      a.side === b.side &&
      a.sides.length === b.sides.length,
    onDrag(grab, dx, dy, ev) {
      const { place, side, locked } = grab;
      const keys = { alt: ev.altKey, shift: ev.shiftKey, locked };
      setSpacing(
        { padding: dragPadding(place.padding, side, dx, dy, keys) },
        `padding.${side}`,
        place.group,
      );
      return { ...grab, sides: sidesOf(side, keys) };
    },
  });
