import { useEffect, useRef } from "preact/hooks";

import { isShortcut, SHORTCUTS } from "@/utils/shortcuts";

interface Drag {
  onMove: (ev: PointerEvent) => void;
  /** The pointer was released. Not called when the drag is cancelled. */
  onDrop: () => void;
  /** Always called last, dropped or cancelled. */
  onEnd: () => void;
}

/** Drags that follow the pointer over the whole page, one at a time. Esc cancels; other keys are blocked so edits don't overlap. */
export function useDrag() {
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);

  /** `begin` runs after blur, so a field being typed in has just been applied. */
  return function startDrag(e: PointerEvent, begin: () => Drag) {
    if (e.button !== 0 || stopDrag.current) return;
    e.preventDefault();
    e.stopPropagation();
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    const { onMove, onDrop, onEnd } = begin();

    const move = (ev: PointerEvent) =>
      ev.pointerId === e.pointerId && onMove(ev);
    const stop = () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("keydown", key, true);
      stopDrag.current = null;
      onEnd();
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      onDrop();
      stop();
    };
    const cancel = (ev: PointerEvent) => ev.pointerId === e.pointerId && stop();
    const key = (ev: KeyboardEvent) => {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (isShortcut(ev, SHORTCUTS.cancelDrag)) stop();
    };
    stopDrag.current = stop;
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    addEventListener("keydown", key, true);
  };
}
