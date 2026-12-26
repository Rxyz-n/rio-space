import type { RefObject } from "preact";
import { useState } from "preact/hooks";

import { boundsOf, contains, rectOf, sameRect } from "@/layout/place";
import type { Guide, Handle, Snapped } from "@/layout/snap";
import { resizeRect, snapMove, snapResize } from "@/layout/snap";
import {
  canGroup,
  contentsOf,
  followGroups,
  pageCards,
  placeOf,
} from "@/model/group";
import { changePlace, freeCards, lockOf } from "@/model/lock";
import type { Card, Doc, Point, Rect } from "@/model/types";
import { dropCards, moveCards, setRect } from "@/store/actions";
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
  /** Every card, the dragged ones in the place they would be dropped in, but not moved yet. */
  cards: Card[];
  /** The Group they would be dropped in, when they come from elsewhere. */
  into: string | null;
  /** Where each dragged card is now, and will be after the drop: on the page, or in the Group they would be in, as `guides`. Also the cards in a Group being resized. */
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

/** Drags and resizes cards; written to the layout on release, as one undo step. A card of a selected group moves the whole group. Cards go into the Group under the pointer, and out of theirs once the pointer leaves it. In a Group they only snap to it and to one another. */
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
  /** The cards in the same place as this one, the page or a Group. Stuck stickers go with their cards: nothing snaps to them, and they stay out of groups. */
  const beside = (card: Card) => freeCards(doc.cards, card.group);

  function begin(e: PointerEvent, card: Card, handle: Handle | null) {
    const dragged =
      !handle && selected.length > 1 && selected.includes(card.id)
        ? doc.cards.filter((c) => selected.includes(c.id))
        : [card];
    if (dragged.length === 1) onSelect([card.id]);
    const ids = dragged.map((c) => c.id);

    const box = scroller.current!;
    const from = { x: box.scrollLeft, y: box.scrollTop };
    const fitGroup = !handle && dragged.every(canGroup);
    /** The Group under the pointer, unless another card covers it there. */
    const groupUnder = ({ x, y }: { x: number; y: number }) => {
      if (!fitGroup) return null;
      const area = box.getBoundingClientRect();
      // Past the edge of the window, as at the edge.
      const point = {
        x: clamp(x - area.left, 0, W) + box.scrollLeft,
        y: clamp(y - area.top, 0, H) + box.scrollTop,
        w: 0,
        h: 0,
      };
      const top = pageCards(doc.cards).findLast(
        (c) =>
          !ids.includes(c.id) &&
          c.type !== "sticker" &&
          c.type !== "pet" &&
          contains(c, point),
      );
      return top?.type === "group" ? top.id : null;
    };
    /** What the drag goes by while the cards are in a place, the page or a Group. */
    const enter = (group: string | null) => {
      const cards =
        group === card.group ? doc.cards : changePlace(doc.cards, ids, group);
      const moving = cards.filter((c) => ids.includes(c.id));
      const place = placeOf(doc, group, { W, H });
      const inGroup = !!group;
      const others = freeCards(cards, group).filter((c) => !ids.includes(c.id));
      return {
        group,
        cards,
        moving,
        origin: boundsOf(moving),
        inGroup,
        around: {
          others,
          frame: place,
          size: place,
          inGroup,
          contents:
            handle && card.type === "group" ? contentsOf(doc, card) : undefined,
        },
      };
    };
    let at = enter(card.group);
    let pointer = { x: e.clientX, y: e.clientY };
    let current: Snapped | null = null;
    let shift: Point = [0, 0];
    let rects = new Map<string, Rect>();
    let reach = { x: 0, y: 0, w: 0, h: 0 };
    let lastTime = performance.now();

    const update = () => {
      const dx = pointer.x - e.clientX + box.scrollLeft - from.x;
      const dy = pointer.y - e.clientY + box.scrollTop - from.y;
      if (!current && Math.hypot(dx, dy) < 4) return;
      const under = handle ? card.group : groupUnder(pointer);
      if (under !== at.group) at = enter(under);
      const { cards, moving, origin, inGroup, around } = at;
      current = handle
        ? snapResize(resizeRect(origin, handle, dx, dy), handle, around)
        : snapMove({ ...origin, x: origin.x + dx, y: origin.y + dy }, around);
      if (handle) {
        const { rect } = current;
        const cards = doc.cards.map((c) =>
          c.id === card.id ? { ...c, ...rect } : c,
        );
        // The cards in a Group already follow, as they will on release: see `commit`.
        rects = new Map(
          followGroups({ ...doc, cards }, doc, doc)
            .cards.filter((c) => c.id === card.id || c.group === card.id)
            .map((c) => [c.id, rectOf(c)]),
        );
      } else {
        shift = [current.rect.x - origin.x, current.rect.y - origin.y];
        const [mx, my] = shift;
        rects = new Map(
          moving.map((c) => [c.id, { ...rectOf(c), x: c.x + mx, y: c.y + my }]),
        );
      }
      if (!inGroup) {
        const { x, y, w, h } = boundsOf(ids.map((id) => rects.get(id)!));
        reach = {
          ...reach,
          w: Math.max(reach.w, x + w),
          h: Math.max(reach.h, y + h),
        };
      }
      const into = at.group === card.group ? null : at.group;
      setDrag({ cards, into, rects, guides: current.guides, reach });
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
        if (!current) return dragged.length > 1 && onSelect([card.id]);
        if (handle) {
          if (!sameRect(current.rect, card)) setRect(card.id, current.rect);
          return;
        }
        if (at.group !== card.group) return dropCards(ids, at.group, shift);
        const [dx, dy] = shift;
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
      // Only cards in one place are selected together.
      const free = beside(card).map((c) => c.id);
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
