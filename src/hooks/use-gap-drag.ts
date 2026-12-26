import { useState } from "preact/hooks";

import type { Seam } from "@/layout/gap";
import { dragGap, sameSeam, seamAt, seamsOf } from "@/layout/gap";
import type { Place } from "@/model/group";
import { freeCards } from "@/model/lock";
import type { Card } from "@/model/types";
import { loadUi, saveUi } from "@/services/platform";
import { getPage } from "@/store";
import { setSpacing } from "@/store/actions";
import type { Spot } from "./use-spacing-drag";
import { useSpacingDrag } from "./use-spacing-drag";

const lockKey = ({ group }: Place) => `gapLocked.${group ?? getPage()}`;
/** Whether the panel shows the gaps as locked: see LockRow. */
const isLocked = (place: Place) =>
  place.gapX === place.gapY && loadUi(lockKey(place), true);

export interface GapGrab {
  /** Where the cards are, as it was when grabbed. */
  place: Place;
  seam: Seam;
  /** Both gaps change together. */
  locked: boolean;
  dragging: boolean;
}

/** The gap between two cards under the pointer in edit mode, and dragging it. */
export function useGapDrag(
  spotAt: (e: PointerEvent) => Spot | null,
  cards: Card[],
  editing: boolean,
  onSelect: (group: string | null) => void,
) {
  const start = useSpacingDrag();
  const [grab, setGrab] = useState<GapGrab | null>(null);

  function grabAt(e: PointerEvent): GapGrab | null {
    const spot = spotAt(e);
    if (!spot) return null;
    const { place, x, y } = spot;
    const { group } = place;
    // Stuck stickers make no gaps: they go with their cards.
    const seam = seamAt(x, y, seamsOf(freeCards(cards, group), place));
    return seam && { place, seam, locked: isLocked(place), dragging: false };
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
    const { place, seam, locked } = found;
    // The panel shows the numbers as they change.
    onSelect(place.group);
    start(e, () => {
      // Or both would lock by themselves when they become the same.
      if (!locked) saveUi(lockKey(place), false);
      const key = locked ? "gap" : seam.axis === "x" ? "gapX" : "gapY";
      setGrab({ ...found, dragging: true });
      return {
        onMove(ev) {
          const d =
            seam.axis === "x" ? ev.clientX - e.clientX : ev.clientY - e.clientY;
          setSpacing(
            dragGap(place, seam.axis, d, { shift: ev.shiftKey, locked }),
            key,
            place.group,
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
