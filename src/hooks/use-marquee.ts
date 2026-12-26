import { useState } from "preact/hooks";

import { overlaps } from "@/layout/place";
import { freeCards } from "@/model/lock";
import type { Card, Rect } from "@/model/types";
import { getDoc } from "@/store";
import { useDrag } from "./use-drag";

interface Options {
  cards: Card[];
  selected: string[];
  onSelect: (ids: string[]) => void;
}

/** A box drawn on the frame selects every card it touches. With Shift they are added to those already selected. */
export function useMarquee({ cards, selected, onSelect }: Options) {
  const start = useDrag();
  const [marquee, setMarquee] = useState<Rect | null>(null);

  /** `area` is what the cards are placed in; it moves when the frame scrolls. */
  function startMarquee(e: PointerEvent, area: HTMLElement) {
    // Cards in a Group aren't selected together with those on the page.
    const before = e.shiftKey
      ? selected.filter((id) => cards.some((c) => c.id === id))
      : [];
    if (!e.shiftKey) onSelect([]);
    start(e, () => {
      const at = (ev: PointerEvent) => {
        const r = area.getBoundingClientRect();
        return { x: ev.clientX - r.left, y: ev.clientY - r.top };
      };
      const from = at(e);
      let pointer = e;
      let drawn = false;
      const update = () => {
        const to = at(pointer);
        if (!drawn && Math.hypot(to.x - from.x, to.y - from.y) < 4) return;
        drawn = true;
        const box = {
          x: Math.min(from.x, to.x),
          y: Math.min(from.y, to.y),
          w: Math.abs(to.x - from.x),
          h: Math.abs(to.y - from.y),
        };
        setMarquee(box);
        // Stickers locked to a card stay out of groups.
        const hit = freeCards(getDoc().cards)
          .filter((c) => overlaps(c, box))
          .map((c) => c.id);
        onSelect([...new Set([...before, ...hit])]);
      };
      const scroller = area.parentElement!;
      scroller.addEventListener("scroll", update);
      return {
        onMove(ev) {
          pointer = ev;
          update();
        },
        onDrop() {},
        onEnd() {
          scroller.removeEventListener("scroll", update);
          setMarquee(null);
        },
      };
    });
  }

  return { marquee, startMarquee };
}
