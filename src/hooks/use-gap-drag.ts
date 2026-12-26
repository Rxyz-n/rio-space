import type { Seam } from "@/layout/gap";
import { dragGap, sameSeam, seamAt } from "@/layout/gap";
import { freeCards } from "@/model/lock";
import type { Card } from "@/model/types";
import { setSpacing } from "@/store/actions";
import type { Grabbed, Spot } from "./use-spacing-drag";
import { isLocked, useGrab } from "./use-spacing-drag";

export interface GapGrab extends Grabbed {
  seam: Seam;
}

/** The gap between two cards under the pointer in edit mode, and dragging it. */
export const useGapDrag = (
  spotAt: (e: PointerEvent) => Spot | null,
  cards: Card[],
  editing: boolean,
  onSelect: (group: string | null) => void,
) =>
  useGrab<GapGrab>({
    of: "gap",
    editing,
    onSelect,
    grabAt(e, last) {
      const spot = spotAt(e);
      if (!spot) return null;
      const { place, x, y } = spot;
      // Stuck stickers make no gaps: they go with their cards.
      const free = freeCards(cards, place.group);
      const seam = seamAt(x, y, free, place, last?.seam);
      const locked = isLocked("gap", place);
      return seam && { place, seam, locked, dragging: false };
    },
    same: (a, b) => sameSeam(a.seam, b.seam),
    onDrag(grab, dx, dy, ev) {
      const { place, seam, locked } = grab;
      const sideways = seam.axis === "x";
      setSpacing(
        dragGap(place, seam.axis, sideways ? dx : dy, {
          shift: ev.shiftKey,
          locked,
        }),
        locked ? "gap" : sideways ? "gapX" : "gapY",
        place.group,
      );
      return grab;
    },
  });
