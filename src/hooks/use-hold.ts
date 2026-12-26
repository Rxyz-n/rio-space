import type { TargetedPointerEvent } from "preact";

import type { Card } from "@/model/types";

const HOLD_MS = 450;

interface Options {
  cards: Card[];
  onHold: (id: string | null) => void;
  startDrag: (e: PointerEvent, card: Card, handle: null) => void;
}

/** Whether the pointer is on a scrollbar of `el`, which lies past its content. Inline elements have no content size, nor scrollbars. */
function onScrollbar(e: PointerEvent, el: HTMLElement) {
  const box = el.getBoundingClientRect();
  return (
    el.clientWidth > 0 &&
    (e.clientX >= box.left + el.clientLeft + el.clientWidth ||
      e.clientY >= box.top + el.clientTop + el.clientHeight)
  );
}

/** Press and hold during normal use to enter edit mode. */
export function useHold({ cards, onHold, startDrag }: Options) {
  return function startHold(e: TargetedPointerEvent<HTMLElement>) {
    const el = e.target as HTMLElement;
    // Dragging a scrollbar sends no pointermove, so it would look like holding still.
    if (e.button !== 0 || onScrollbar(e, el)) return;
    const slot = el.closest<HTMLElement>("[data-id]");
    // On a card in a Group, the Group.
    const outer = slot?.parentElement?.closest<HTMLElement>("[data-id]");
    const id = (outer ?? slot)?.dataset.id ?? null;
    const timer = setTimeout(() => {
      stop();
      onHold(id);
      // Still pressed: the drag can continue right away, without releasing and pressing again.
      const card = cards.find((c) => c.id === id);
      if (card) startDrag(e, card, null);
    }, HOLD_MS);
    const move = (ev: PointerEvent) =>
      Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 6 && stop();
    const stop = () => {
      clearTimeout(timer);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", stop);
      removeEventListener("pointercancel", stop);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", stop);
    addEventListener("pointercancel", stop);
  };
}
