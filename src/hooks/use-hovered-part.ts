import { useEffect, useState } from "preact/hooks";

import type { PartId } from "@/model/parts";
import { modHeld } from "@/utils/shortcuts";

/** The part of a card's widget under the pointer. Measured, because the content of a card is inert while editing. */
export function partAt(e: MouseEvent, card: string): PartId | null {
  const slot = document.querySelector(`[data-id="${card}"]`);
  if (!slot) return null;
  const parts = [...slot.querySelectorAll<HTMLElement>("[data-part]")];
  // The last one is on top when they overlap.
  const hit = parts.findLast((el) => {
    const box = el.getBoundingClientRect();
    return (
      e.clientX >= box.left &&
      e.clientX <= box.right &&
      e.clientY >= box.top &&
      e.clientY <= box.bottom
    );
  });
  return (hit?.dataset.part as PartId | undefined) ?? null;
}

interface Hovered {
  card: string;
  part: PartId;
}

/** The part that a click would pick: on the card whose parts are being edited, or on any card while Ctrl is held. */
export function useHoveredPart(editing: boolean, inspected: string | null) {
  const [hovered, setHovered] = useState<Hovered | null>(null);
  useEffect(() => {
    if (!editing) return;
    let last: PointerEvent | null = null;
    const update = (mod: boolean) => {
      const card =
        last?.target instanceof Element &&
        last.target.closest<HTMLElement>("[data-id]")?.dataset.id;
      const part =
        card && (mod || card === inspected) ? partAt(last!, card) : null;
      const next = card && part ? { card, part } : null;
      // The same object while nothing changes, so moving the pointer doesn't redraw the board.
      setHovered((old) =>
        old?.card === next?.card && old?.part === next?.part ? old : next,
      );
    };
    const onMove = (e: PointerEvent) => {
      last = e;
      update(modHeld(e));
    };
    const onKey = (e: KeyboardEvent) => update(modHeld(e));
    addEventListener("pointermove", onMove);
    addEventListener("keydown", onKey);
    addEventListener("keyup", onKey);
    return () => {
      removeEventListener("pointermove", onMove);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
      setHovered(null);
    };
  }, [editing, inspected]);
  return hovered;
}
