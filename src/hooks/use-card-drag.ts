import type { RefObject } from "preact";
import { useState } from "preact/hooks";

import { boundsOf, rectOf, sameRect } from "@/layout/place";
import type { Guide, Handle, Snapped } from "@/layout/snap";
import { resizeRect, snapMove, snapResize } from "@/layout/snap";
import { KEEP_PX } from "@/model/constants";
import { freeCards, lockOf } from "@/model/lock";
import type { Card, Doc, Rect } from "@/model/types";
import { moveCards, setRect } from "@/store/actions";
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
  /** Where each dragged card is now, and will be after the drop. */
  rects: Map<string, Rect>;
  guides: Guide[];
  /** From the frame's corner to the farthest the cards have been. The scroll area only grows during a drag: shrinking would scroll the frame under the user's hand. */
  reach: Rect;
}

interface Options {
  doc: Doc;
  W: number;
  H: number;
  scroller: RefObject<HTMLDivElement | null>;
  selected: string[];
  onSelect: (ids: string[]) => void;
}

/** Drags and resizes cards; written to the layout on release, as one undo step. A card of a selected group moves the whole group. */
export function useCardDrag({
  doc,
  W,
  H,
  scroller,
  selected,
  onSelect,
}: Options) {
  const start = useDrag();
  const [drag, setDrag] = useState<Drag | null>(null);

  function begin(e: PointerEvent, card: Card, handle: Handle | null) {
    const group =
      !handle && selected.length > 1 && selected.includes(card.id)
        ? doc.cards.filter((c) => selected.includes(c.id))
        : [card];
    if (group.length === 1) onSelect([card.id]);
    const ids = group.map((c) => c.id);

    const box = scroller.current!;
    const from = { x: box.scrollLeft, y: box.scrollTop };
    const origin = boundsOf(group);
    // Each card keeps part of itself on screen, so the group stops as a whole.
    const least = {
      x: Math.max(...group.map((c) => KEEP_PX - c.w - c.x)),
      y: Math.max(...group.map((c) => KEEP_PX - c.h - c.y)),
    };
    const around = {
      // Stuck stickers go with their cards: nothing snaps to them.
      others: freeCards(doc.cards).filter((c) => !ids.includes(c.id)),
      frame: doc.frame,
      size: { W, H },
    };
    let pointer = { x: e.clientX, y: e.clientY };
    let current: Snapped | null = null;
    let rects = new Map<string, Rect>();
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
      if (handle) rects = new Map([[card.id, current.rect]]);
      else {
        const mx = Math.max(current.rect.x - origin.x, least.x);
        const my = Math.max(current.rect.y - origin.y, least.y);
        rects = new Map(
          group.map((c) => [c.id, { ...rectOf(c), x: c.x + mx, y: c.y + my }]),
        );
      }
      const { x, y, w, h } = boundsOf([...rects.values()]);
      reach = {
        ...reach,
        w: Math.max(reach.w, x + w),
        h: Math.max(reach.h, y + h),
      };
      setDrag({ rects, guides: current.guides, reach });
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
        // A press on a card of the group, without moving it, selects that card alone.
        if (!current) return group.length > 1 && onSelect([card.id]);
        if (handle) {
          if (!sameRect(current.rect, origin)) setRect(card.id, current.rect);
          return;
        }
        const moved = rects.get(card.id)!;
        const dx = moved.x - card.x;
        const dy = moved.y - card.y;
        if (dx || dy) moveCards(ids, ({ x, y }) => ({ x: x + dx, y: y + dy }));
      },
      onEnd() {
        cancelAnimationFrame(frame);
        box.removeEventListener("scroll", update);
        setDrag(null);
      },
    };
  }

  function startDrag(e: PointerEvent, card: Card, handle: Handle | null) {
    // A sticker locked to a card is only selected, alone: it doesn't move, nor join a group.
    if (!handle && lockOf(card)) {
      if (e.button !== 0) return;
      e.stopPropagation();
      if (!e.shiftKey) onSelect([card.id]);
      return;
    }
    // Shift adds the card to the selection, or takes it out, without moving anything.
    if (e.shiftKey && !handle) {
      if (e.button !== 0) return;
      e.stopPropagation();
      const free = freeCards(doc.cards).map((c) => c.id);
      onSelect(
        selected.includes(card.id)
          ? selected.filter((id) => id !== card.id)
          : [...selected.filter((id) => free.includes(id)), card.id],
      );
      return;
    }
    start(e, () => begin(e, card, handle));
  }

  return { drag, startDrag };
}
