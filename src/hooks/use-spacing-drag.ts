import { useState } from "preact/hooks";

import type { Place } from "@/model/group";
import { placeOf } from "@/model/group";
import { loadUi, saveUi } from "@/services/platform";
import { getDoc, getPage, holdDrag, undo } from "@/store";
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

type Spacing = "padding" | "gap";

const lockKey = (of: Spacing, { group }: Place) =>
  `${of}Locked.${group ?? getPage()}`;

/** Whether the panel shows these numbers as locked, so they change together: see LockRow. */
export function isLocked(of: Spacing, place: Place) {
  const { padding, gapX, gapY } = place;
  const same =
    of === "gap" ? gapX === gapY : padding.every((n) => n === padding[0]);
  return same && loadUi(lockKey(of, place), true);
}

/** A padding or gap under the pointer. */
export interface Grabbed {
  /** What it is of, as it was when grabbed. */
  place: Place;
  locked: boolean;
  dragging: boolean;
}

interface Options<G> {
  of: Spacing;
  editing: boolean;
  /** Selects the Group, or nothing for the page: the panel then shows the numbers as they change. */
  onSelect: (group: string | null) => void;
  /** `last`: the one shown until now. */
  grabAt: (e: PointerEvent, last: G | null) => G | null;
  /** Whether two grabs look the same. */
  same: (a: G, b: G) => boolean;
  /** Changes the numbers, dragged by `dx`, `dy` from what they were in `grab`. Returns the grab to show. */
  onDrag: (grab: G, dx: number, dy: number, ev: PointerEvent) => G;
}

/** The padding or gap under the pointer in edit mode, and dragging it. */
export function useGrab<G extends Grabbed>({
  of,
  editing,
  onSelect,
  grabAt,
  same,
  onDrag,
}: Options<G>) {
  const start = useSpacingDrag();
  const [grab, setGrab] = useState<G | null>(null);
  return {
    grab: editing ? grab : null,
    onPointerMove(e: PointerEvent) {
      if (grab?.dragging) return;
      // A button held down: another drag, like a box being drawn, is going on.
      const next = editing && !e.buttons ? grabAt(e, grab) : null;
      if (next && grab ? !same(next, grab) : next !== grab) setGrab(next);
    },
    onPointerLeave() {
      if (!grab?.dragging) setGrab(null);
    },
    /** Whether the press was on one, which then takes it. */
    onPointerDown(e: PointerEvent): boolean {
      const found = editing && e.button === 0 ? grabAt(e, grab) : null;
      if (!found) return false;
      const { group } = found.place;
      onSelect(group);
      start(e, () => {
        // Read again: a field being typed in has just been applied.
        const place = placeOf(getDoc(), group, found.place);
        const locked = isLocked(of, place);
        // Or they would lock by themselves when they become the same.
        if (!locked) saveUi(lockKey(of, place), false);
        const held = { ...found, place, locked, dragging: true };
        setGrab(held);
        return {
          onMove: (ev) =>
            setGrab(
              onDrag(held, ev.clientX - e.clientX, ev.clientY - e.clientY, ev),
            ),
          // Still under the pointer: shown until it moves away.
          onEnd: () => setGrab({ ...found, dragging: false }),
        };
      });
      return true;
    },
  };
}
