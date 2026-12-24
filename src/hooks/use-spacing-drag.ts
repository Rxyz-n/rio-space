import { holdDrag, undo } from "@/store";
import { useDrag } from "./use-drag";

interface SpacingDrag {
  /** Changes the layout at once, so cards follow. */
  onMove: (ev: PointerEvent) => void;
  onEnd: () => void;
}

/** Drags of the frame's padding and gaps. Each is one undo step; Esc goes back to where it began. */
export function useSpacingDrag() {
  const start = useDrag();
  return (e: PointerEvent, begin: () => SpacingDrag) =>
    start(e, () => {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      holdDrag();
      let changed = false;
      let dropped = false;
      const { onMove, onEnd } = begin();
      return {
        onMove(ev) {
          onMove(ev);
          changed = true;
        },
        onDrop() {
          dropped = true;
        },
        onEnd() {
          if (changed && !dropped) undo();
          onEnd();
        },
      };
    });
}
