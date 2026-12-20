import type { RefObject } from "preact";
import { useState } from "preact/hooks";

import { rectOf, sameRect } from "@/layout/place";
import type { Guide, Handle, Snapped } from "@/layout/snap";
import { resizeRect, snapMove, snapResize } from "@/layout/snap";
import { KEEP_PX } from "@/model/constants";
import type { Card, Doc, Rect } from "@/model/types";
import { setRect } from "@/store/actions";
import { clamp } from "@/utils";
import { useDrag } from "./use-drag";

/** Near the edges of the screen the frame scrolls by itself: faster the closer, up to this speed. */
const EDGE_PX = 48;
const SCROLL_PX_PER_S = 900;

/** Scroll speed, from -1 to 1. A card grabbed close to an edge only scrolls once it is moved further towards it. */
function edgePush(pointer: number, start: number, size: number) {
  const end = pointer - Math.max(size - EDGE_PX, start);
  const begin = Math.min(EDGE_PX, start) - pointer;
  return clamp((Math.max(end, 0) - Math.max(begin, 0)) / EDGE_PX, -1, 1);
}

interface Drag {
  id: string;
  /** Where the card is now, and will be after the drop. */
  rect: Rect;
  guides: Guide[];
  /** From the frame's corner to the farthest the card has been. The scroll area only grows during a drag: shrinking would scroll the frame under the user's hand. */
  reach: Rect;
}

interface Options {
  doc: Doc;
  W: number;
  H: number;
  scroller: RefObject<HTMLDivElement | null>;
  /** A card, or a handle on it, was pressed. */
  onPress: (id: string, e: PointerEvent, handle: Handle | null) => void;
  /** A card, or a handle on it, was pressed and released without moving it. */
  onClick: (id: string, e: PointerEvent) => void;
}

/** Drags and resizes cards; written to the layout on release, as one undo step. */
export function useCardDrag({
  doc,
  W,
  H,
  scroller,
  onPress,
  onClick,
}: Options) {
  const start = useDrag();
  const [drag, setDrag] = useState<Drag | null>(null);

  function begin(e: PointerEvent, card: Card, handle: Handle | null) {
    onPress(card.id, e, handle);

    const box = scroller.current!;
    const from = { x: box.scrollLeft, y: box.scrollTop };
    const origin = rectOf(card);
    const around = {
      others: doc.cards.filter((c) => c.id !== card.id),
      frame: doc.frame,
      size: { W, H },
    };
    let pointer = { x: e.clientX, y: e.clientY };
    let current: Snapped | null = null;
    let reach = { x: 0, y: 0, w: 0, h: 0 };
    let lastTime = performance.now();

    const update = () => {
      const dx = pointer.x - e.clientX + box.scrollLeft - from.x;
      const dy = pointer.y - e.clientY + box.scrollTop - from.y;
      if (!current && Math.hypot(dx, dy) < 4) return;
      current = handle
        ? snapResize(resizeRect(origin, handle, dx, dy), handle, around)
        : snapMove(
            {
              ...origin,
              // Part of it stays on screen, even when the pointer leaves the window.
              x: Math.min(origin.x + dx, W + box.scrollLeft - KEEP_PX),
              y: Math.min(origin.y + dy, H + box.scrollTop - KEEP_PX),
            },
            around,
          );
      const { x, y, w, h } = current.rect;
      reach = {
        ...reach,
        w: Math.max(reach.w, x + w),
        h: Math.max(reach.h, y + h),
      };
      setDrag({ id: card.id, ...current, reach });
    };
    const autoScroll = (time: number) => {
      const step = (SCROLL_PX_PER_S * (time - lastTime)) / 1000;
      lastTime = time;
      if (current) {
        box.scrollLeft += edgePush(pointer.x, e.clientX, W) * step;
        box.scrollTop += edgePush(pointer.y, e.clientY, H) * step;
      }
      frame = requestAnimationFrame(autoScroll);
    };
    let frame = requestAnimationFrame(autoScroll);
    box.addEventListener("scroll", update);
    return {
      onMove(ev: PointerEvent) {
        pointer = { x: ev.clientX, y: ev.clientY };
        update();
      },
      onDrop() {
        if (!current) onClick(card.id, e);
        if (current && !sameRect(current.rect, origin))
          setRect(card.id, current.rect);
      },
      onEnd() {
        cancelAnimationFrame(frame);
        box.removeEventListener("scroll", update);
        setDrag(null);
      },
    };
  }

  const startDrag = (e: PointerEvent, card: Card, handle: Handle | null) =>
    start(e, () => begin(e, card, handle));

  return { drag, startDrag };
}
