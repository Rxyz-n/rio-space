import { useState } from "preact/hooks";

import type { Seam } from "@/layout/gap";
import { dragGap, sameSeam, seamAt, seamsOf } from "@/layout/gap";
import type { Card, Frame } from "@/model/types";
import { loadUi } from "@/services/platform";
import { setSpacing } from "@/store/actions";
import { useSpacingDrag } from "./use-spacing-drag";

/** The gap lock of the frame panel. */
const isLocked = () => loadUi("gapLocked", true);

export interface GapGrab {
  seam: Seam;
  /** Both gaps change together. */
  locked: boolean;
  dragging: boolean;
}

/** The gap between two cards under the pointer in edit mode, and dragging it. */
export function useGapDrag(
  cards: Card[],
  frame: Frame,
  editing: boolean,
  onSelect: (id: null) => void,
) {
  const start = useSpacingDrag();
  const [grab, setGrab] = useState<GapGrab | null>(null);

  /** The frame's own area is under the pointer, in a gap: neither a card nor anything on it. */
  function grabAt(e: PointerEvent): GapGrab | null {
    const box = e.currentTarget as HTMLElement;
    if (e.target !== box) return null;
    const r = box.getBoundingClientRect();
    const seam = seamAt(
      e.clientX - r.left,
      e.clientY - r.top,
      seamsOf(cards, frame),
    );
    return seam && { seam, locked: isLocked(), dragging: false };
  }

  function onPointerMove(e: PointerEvent) {
    if (grab?.dragging) return;
    // A button held down: another drag, like a box being drawn, is going on.
    const next = editing && !e.buttons ? grabAt(e) : null;
    const same = next && grab && sameSeam(next.seam, grab.seam);
    if (!same && (next || grab)) setGrab(next);
  }

  /** Whether the press was in a gap, which then takes it. */
  function onPointerDown(e: PointerEvent): boolean {
    const found = editing ? grabAt(e) : null;
    if (!found) return false;
    // The frame panel shows the numbers as they change.
    onSelect(null);
    const { seam, locked } = found;
    start(e, () => {
      const from = { gapX: frame.gapX, gapY: frame.gapY };
      const key = locked ? "gap" : seam.axis === "x" ? "gapX" : "gapY";
      setGrab({ ...found, dragging: true });
      return {
        onMove(ev) {
          const d =
            seam.axis === "x" ? ev.clientX - e.clientX : ev.clientY - e.clientY;
          setSpacing(
            dragGap(from, seam.axis, d, { shift: ev.shiftKey, locked }),
            key,
          );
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
