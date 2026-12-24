import type { RefObject } from "preact";
import { useRef, useState } from "preact/hooks";

import { useCardDrag } from "@/hooks/use-card-drag";
import { useGapDrag } from "@/hooks/use-gap-drag";
import { useHold } from "@/hooks/use-hold";
import { useMarquee } from "@/hooks/use-marquee";
import { usePaddingDrag } from "@/hooks/use-padding-drag";
import { scrollSize } from "@/layout/place";
import { freeCards, lockedRect, lockOf } from "@/model/lock";
import { withPalette } from "@/model/palette";
import type { Card, Doc, Rect } from "@/model/types";
import { clsx } from "@/utils";
import { secondaryOf, splitAlpha } from "@/utils/color";
import { borderRoom, px } from "@/utils/style";
import { Background } from "./background";
import { CardSlot } from "./card-slot";
import { EffectLayer } from "./effect-layer";
import { FrameBorder } from "./frame-border";
import { GapHandle } from "./gap-handle";
import { Guides } from "./guides";
import { PaddingHandle } from "./padding-handle";
import { Pet } from "./pet";
import { GroupSelection, Selection } from "./selection";

interface Props {
  doc: Doc;
  /** Room inside the frame's border, px. */
  W: number;
  H: number;
  editing: boolean;
  selected: string[];
  scroller: RefObject<HTMLDivElement | null>;
  /** A card to point out, outlined. */
  marked: string | null;
  /** Set while a card is being chosen for this sticker to lock to. */
  locking: string | null;
  onSelect: (ids: string[]) => void;
  onHold: (id: string | null) => void;
  onLock: (card: string) => void;
}

export function Board({
  doc,
  W,
  H,
  editing,
  selected,
  scroller,
  marked,
  locking,
  onSelect,
  onHold,
  onLock,
}: Props) {
  const { drag, startDrag } = useCardDrag({
    doc,
    W,
    H,
    scroller,
    selected,
    onSelect,
  });
  const startHold = useHold({ cards: doc.cards, onHold, startDrag });
  const { frame, cards, palette } = doc;
  // Stuck stickers make no gaps: they go with their cards.
  const free = freeCards(cards);
  const pad = usePaddingDrag(frame.padding, editing, () => onSelect([]));
  const gap = useGapDrag(free, frame, editing, () => onSelect([]));
  // The padding comes first where both are under the pointer.
  const gapGrab = pad.grab ? null : gap.grab;
  // Left and right padding, and gaps between cards side by side, are dragged sideways.
  const sideways = pad.grab
    ? pad.grab.side % 2 === 1
    : gapGrab?.seam.axis === "x";
  const content = useRef<HTMLDivElement>(null);
  const { marquee, startMarquee } = useMarquee({ cards, selected, onSelect });

  const area = scrollSize(drag ? [...cards, drag.reach] : cards, frame, {
    W,
    H,
  });
  const chosen = editing ? cards.filter((c) => selected.includes(c.id)) : [];
  const active = chosen.length === 1 ? chosen[0] : undefined;
  /** Where a card is shown: a stuck sticker slides with its card. */
  const rect = (c: Card): Rect => {
    const lock = lockOf(c);
    const to = lock && drag?.rects.get(lock.card);
    return drag?.rects.get(c.id) ?? (to ? lockedRect(c, lock, to) : c);
  };
  /** While a card to lock to is chosen: the one under the pointer. */
  const [hovered, setHovered] = useState<string | null>(null);
  const pointed = marked ?? (locking ? hovered : null);
  const pointedOut =
    editing && cards.find((c) => c.id === pointed && c.type !== "sticker");

  return (
    <main
      class="fixed inset-0 h-screen w-screen select-none"
      // Every card follows these, also those of a component.
      style={{
        "--alert": palette.alert,
        "--warning": palette.warning,
        "--positive": palette.positive,
        // For what opens over the page from a card: see PAGE_COLORS.
        "--page-card": splitAlpha(palette.card).hex,
        "--page-text": palette.text,
        "--page-secondary": secondaryOf(palette.secondary, palette.text),
        "--page-accent": palette.accent,
      }}
    >
      <Background fills={frame.fills} />
      {!frame.effect.over && (
        <EffectLayer effect={frame.effect} w={W} h={H} big />
      )}
      <FrameBorder borders={frame.borders} />
      <div
        ref={scroller}
        class={clsx(
          "absolute",
          frame.overflow === "clip"
            ? "overflow-clip"
            : "overflow-auto [scrollbar-width:thin]",
        )}
        // Inside the frame's border, as a card's content is inside its own.
        style={{
          inset: borderRoom(frame.borders)
            .map((n) => `${n}px`)
            .join(" "),
        }}
        onPointerDown={(e) => {
          // The content covers everything, so a press on the scroller itself means the scrollbar was pressed.
          if (e.target === e.currentTarget || locking) return;
          if (editing) startMarquee(e, content.current!);
          else startHold(e);
        }}
      >
        <div
          ref={content}
          class={clsx(
            "relative overflow-clip",
            !!(pad.grab || gapGrab) &&
              (sideways ? "cursor-ew-resize" : "cursor-ns-resize"),
          )}
          // 100%, not the window's size: one scrollbar takes room, which would bring up the other one.
          style={{
            width: area.W > W ? `${area.W}px` : "100%",
            height: area.H > H ? `${area.H}px` : "100%",
          }}
          onPointerMove={(e) => {
            pad.onPointerMove(e);
            gap.onPointerMove(e);
            // Only while choosing, so moving over cards doesn't render the board again otherwise.
            const slot = locking
              ? (e.target as Element).closest<HTMLElement>("[data-id]")
              : null;
            setHovered(slot?.dataset.id ?? null);
          }}
          onPointerLeave={() => {
            pad.onPointerLeave();
            gap.onPointerLeave();
            setHovered(null);
          }}
          onPointerDown={(e) =>
            !locking && (pad.onPointerDown(e) || gap.onPointerDown(e))
          }
        >
          {cards.map((c, i) => (
            <CardSlot
              key={c.id}
              card={{ ...c, style: withPalette(c.style, palette) }}
              rect={rect(c)}
              z={i + 1}
              editing={editing}
              dragging={rect(c) !== c}
              // A sticker can't be locked to.
              lockable={locking ? c.type !== "sticker" : undefined}
              onSelect={() => onSelect([c.id])}
              onEdit={() => onHold(c.id)}
              onDragStart={(e) => {
                if (!locking) return startDrag(e, c, null);
                e.preventDefault();
                e.stopPropagation();
                if (e.button === 0 && c.type !== "sticker") onLock(c.id);
              }}
            />
          ))}
          {cards
            .filter((c) => c.type === "pet")
            .map((c, i) => (
              <Pet
                key={c.id}
                id={c.id}
                cards={cards.map((other) => ({
                  ...other,
                  ...rect(other),
                  style: withPalette(other.style, palette),
                }))}
                // What can be seen of the page, also by scrolling.
                size={frame.overflow === "clip" ? { W, H } : area}
                z={cards.length + 1}
                editing={editing}
                // One a page: other beds are empty.
                hasCat={i === 0}
              />
            ))}
          {active && (
            <Selection
              key={`selection-${active.id}`}
              rect={rect(active)}
              locked={!!lockOf(active)}
              onResizeStart={(e, handle) => startDrag(e, active, handle)}
            />
          )}
          {pointedOut && (
            <div
              class="pointer-events-none absolute z-2000 outline-2 outline-dashed outline-accent"
              style={px(rect(pointedOut))}
            />
          )}
          {chosen.length > 1 && (
            <GroupSelection
              rects={chosen}
              shift={{
                x: rect(chosen[0]).x - chosen[0].x,
                y: rect(chosen[0]).y - chosen[0].y,
              }}
            />
          )}
          {marquee && (
            <div
              // On a layer of its own, so growing it doesn't paint the cards under it again.
              class="pointer-events-none absolute z-2000 border border-solid border-accent bg-accent/10 will-change-transform"
              style={px(marquee)}
            />
          )}
          {drag && <Guides guides={drag.guides} />}
          {pad.grab && (
            <PaddingHandle grab={pad.grab} padding={frame.padding} />
          )}
          {gapGrab && <GapHandle grab={gapGrab} cards={free} frame={frame} />}
        </div>
      </div>
      {frame.effect.over && (
        // Over every card, under the selection and what is dragged.
        <div
          class="pointer-events-none absolute inset-0"
          style={{ zIndex: cards.length + 1 }}
        >
          <EffectLayer effect={frame.effect} w={W} h={H} big />
        </div>
      )}
    </main>
  );
}
