import { useState } from "preact/hooks";

import type { Side } from "@/layout/padding";
import { dragPadding, paddingAt, sidesOf } from "@/layout/padding";
import type { Four } from "@/model/types";
import { loadUi } from "@/services/platform";
import { holdDrag, undo } from "@/store";
import { setSpacing } from "@/store/actions";
import { useDrag } from "./use-drag";

/** The padding lock of the frame panel. */
const isLocked = () => loadUi("paddingLocked", true);

export interface Grab {
  side: Side;
  /** Every side that changes with it: all four when locked, two with Alt. */
  sides: Side[];
  /** Middle of the part of the side on screen, in the frame's px: where the handle goes. */
  mid: number;
  dragging: boolean;
}

/** The padding band under the pointer in edit mode, and dragging it. A card or the scrollbar under the pointer comes first. Each change goes to the layout at once so cards follow; the drag is one undo step. */
export function usePaddingDrag(
  padding: Four,
  editing: boolean,
  onSelect: (id: null) => void,
) {
  const start = useDrag();
  const [grab, setGrab] = useState<Grab | null>(null);

  /** The frame's own area is under the pointer: neither a card nor anything on it. */
  function grabAt(e: PointerEvent): Grab | null {
    const box = e.currentTarget as HTMLElement;
    if (e.target !== box) return null;
    const r = box.getBoundingClientRect();
    const side = paddingAt(e.clientX - r.left, e.clientY - r.top, padding, {
      W: box.clientWidth,
      H: box.clientHeight,
    });
    if (side === null) return null;
    // The part of the side the scroller shows, inside the frame's border.
    const view = (box.parentElement as HTMLElement).getBoundingClientRect();
    const [from, to, start, end] =
      side % 2
        ? [r.top, r.bottom, view.top, view.bottom]
        : [r.left, r.right, view.left, view.right];
    const mid = (Math.max(from, start) + Math.min(to, end)) / 2 - from;
    const keys = { alt: e.altKey, shift: e.shiftKey, locked: isLocked() };
    return { side, sides: sidesOf(side, keys), mid, dragging: false };
  }

  function onPointerMove(e: PointerEvent) {
    if (grab?.dragging) return;
    // A button held down: another drag, like a box being drawn, is going on.
    const next = editing && !e.buttons ? grabAt(e) : null;
    if (next?.side !== grab?.side || next?.sides.length !== grab?.sides.length)
      setGrab(next);
  }

  /** Whether the press was on a padding band, which then takes it. */
  function onPointerDown(e: PointerEvent): boolean {
    const found = editing ? grabAt(e) : null;
    if (!found) return false;
    // The frame panel shows the numbers as they change.
    onSelect(null);
    start(e, () => {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      holdDrag();
      const locked = isLocked();
      let changed = false;
      let dropped = false;
      setGrab({ ...found, dragging: true });
      return {
        onMove(ev) {
          const keys = { alt: ev.altKey, shift: ev.shiftKey, locked };
          const dx = ev.clientX - e.clientX;
          const dy = ev.clientY - e.clientY;
          setSpacing(
            { padding: dragPadding(padding, found.side, dx, dy, keys) },
            `padding.${found.side}`,
          );
          setGrab({
            ...found,
            sides: sidesOf(found.side, keys),
            dragging: true,
          });
          changed = true;
        },
        onDrop() {
          dropped = true;
        },
        onEnd() {
          // Esc: back to where the drag began.
          if (changed && !dropped) undo();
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
