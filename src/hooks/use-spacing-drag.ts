import type { Place } from "@/model/group";
import { getDoc, holdDrag, undo } from "@/store";
import { useDrag } from "./use-drag";

/** What is under the pointer when no card is, nor anything on it: the page or a Group, and where in it. */
export interface Spot {
  place: Place;
  x: number;
  y: number;
}

interface SpacingDrag {
  /** Changes the layout at once, so cards follow. */
  onMove: (ev: PointerEvent) => void;
  onEnd: () => void;
}

/** Drags of the padding and gaps of the page or a Group. Each is one undo step; Esc goes back to where it began. */
export function useSpacingDrag() {
  const start = useDrag();
  return (e: PointerEvent, begin: () => SpacingDrag) =>
    start(e, () => {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      holdDrag();
      const before = getDoc();
      let dropped = false;
      const { onMove, onEnd } = begin();
      return {
        onMove,
        onDrop() {
          dropped = true;
        },
        onEnd() {
          // Not when the numbers are as they were: that would take back the change before.
          if (!dropped && getDoc() !== before) undo();
          onEnd();
        },
      };
    });
}
