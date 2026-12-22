import type { RefObject } from "preact";
import { useRef } from "preact/hooks";

import { useCardDrag } from "@/hooks/use-card-drag";
import { useGapDrag } from "@/hooks/use-gap-drag";
import { useHold } from "@/hooks/use-hold";
import { useMarquee } from "@/hooks/use-marquee";
import { usePaddingDrag } from "@/hooks/use-padding-drag";
import { scrollSize } from "@/layout/place";
import { withPalette } from "@/model/palette";
import type { Card, Doc } from "@/model/types";
import { clsx } from "@/utils";
import { borderRoom, px } from "@/utils/style";
import { Background } from "./background";
import { CardSlot } from "./card-slot";
import { FrameBorder } from "./frame-border";
import { GapHandle } from "./gap-handle";
import { Guides } from "./guides";
import { PaddingHandle } from "./padding-handle";
import { GroupSelection, Selection } from "./selection";

interface Props {
  doc: Doc;
  /** Room inside the frame's border, px. */
  W: number;
  H: number;
  editing: boolean;
  selected: string[];
  scroller: RefObject<HTMLDivElement | null>;
  onSelect: (ids: string[]) => void;
  onHold: (id: string | null) => void;
}

export function Board({
  doc,
  W,
  H,
  editing,
  selected,
  scroller,
  onSelect,
  onHold,
}: Props) {
  const { drag, startDrag } = useCardDrag({
    doc,
    W,
    H,
    scroller,
    selected,
    onSelect,
  });
  const startHold = useHold({ cards: doc.cards, editing, onHold, startDrag });
  const { frame, cards, palette } = doc;
  const pad = usePaddingDrag(frame.padding, editing, () => onSelect([]));
  const gap = useGapDrag(cards, frame, editing, () => onSelect([]));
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
  const rect = (c: Card) => drag?.rects.get(c.id) ?? c;

  return (
    <main
      class="fixed inset-0 h-screen w-screen select-none"
      // Every card follows these, also those of a component.
      style={{
        "--alert": palette.alert,
        "--warning": palette.warning,
        "--positive": palette.positive,
      }}
    >
      <Background fills={frame.fills} />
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
          if (e.target === e.currentTarget) return;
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
          }}
          onPointerLeave={() => {
            pad.onPointerLeave();
            gap.onPointerLeave();
          }}
          onPointerDown={(e) => pad.onPointerDown(e) || gap.onPointerDown(e)}
        >
          {cards.map((c, i) => (
            <CardSlot
              key={c.id}
              card={{ ...c, style: withPalette(c.style, palette) }}
              rect={rect(c)}
              z={i + 1}
              editing={editing}
              dragging={!!drag?.rects.has(c.id)}
              onSelect={() => onSelect([c.id])}
              onDragStart={(e) => startDrag(e, c, null)}
            />
          ))}
          {active && (
            <Selection
              key={`selection-${active.id}`}
              rect={rect(active)}
              onResizeStart={(e, handle) => startDrag(e, active, handle)}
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
          {gapGrab && <GapHandle grab={gapGrab} cards={cards} frame={frame} />}
        </div>
      </div>
    </main>
  );
}
