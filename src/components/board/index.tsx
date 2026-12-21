import type { RefObject } from "preact";

import { useCardDrag } from "@/hooks/use-card-drag";
import { useHold } from "@/hooks/use-hold";
import { usePaddingDrag } from "@/hooks/use-padding-drag";
import { scrollSize } from "@/layout/place";
import type { Card, Doc } from "@/model/types";
import { clsx } from "@/utils";
import { borderRoom } from "@/utils/style";
import { Background } from "./background";
import { CardSlot } from "./card-slot";
import { FrameBorder } from "./frame-border";
import { Guides } from "./guides";
import { PaddingHandle } from "./padding-handle";
import { Selection } from "./selection";

interface Props {
  doc: Doc;
  /** Room inside the frame's border, px. */
  W: number;
  H: number;
  editing: boolean;
  selected: string | null;
  /** The selected card jumps to its new place: it is being moved with the arrow keys or the properties panel. */
  jumping: boolean;
  scroller: RefObject<HTMLDivElement | null>;
  onSelect: (id: string | null) => void;
  onHold: (id: string | null) => void;
}

export function Board({
  doc,
  W,
  H,
  editing,
  selected,
  jumping,
  scroller,
  onSelect,
  onHold,
}: Props) {
  const { drag, startDrag } = useCardDrag({ doc, W, H, scroller, onSelect });
  const startHold = useHold({ cards: doc.cards, editing, onHold, startDrag });
  const { frame, cards } = doc;
  const pad = usePaddingDrag(frame.padding, editing, onSelect);

  const area = scrollSize(drag ? [...cards, drag.reach] : cards, frame, {
    W,
    H,
  });
  const active = editing ? cards.find((c) => c.id === selected) : undefined;
  const rect = (c: Card) => (drag?.id === c.id ? drag.rect : c);

  return (
    <main class="fixed inset-0 h-screen w-screen select-none">
      <Background fills={frame.fills} />
      <FrameBorder border={frame.border} />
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
          inset: borderRoom(frame.border)
            .map((n) => `${n}px`)
            .join(" "),
        }}
        onPointerDown={(e) => {
          // The content covers everything, so a press on the scroller itself means the scrollbar was pressed.
          if (e.target === e.currentTarget) return;
          if (editing) onSelect(null);
          else startHold(e);
        }}
      >
        <div
          class={clsx(
            "relative overflow-clip",
            !!pad.grab &&
              (pad.grab.side % 2 ? "cursor-ew-resize" : "cursor-ns-resize"),
          )}
          // 100%, not the window's size: one scrollbar takes room, which would bring up the other one.
          style={{
            width: area.W > W ? `${area.W}px` : "100%",
            height: area.H > H ? `${area.H}px` : "100%",
          }}
          onPointerMove={pad.onPointerMove}
          onPointerLeave={pad.onPointerLeave}
          onPointerDown={pad.onPointerDown}
        >
          {cards.map((c, i) => (
            <CardSlot
              key={c.id}
              card={c}
              rect={rect(c)}
              z={i + 1}
              editing={editing}
              dragging={drag?.id === c.id}
              glide={!(jumping && c.id === selected)}
              onSelect={() => onSelect(c.id)}
              onDragStart={(e) => startDrag(e, c, null)}
            />
          ))}
          {active && (
            <Selection
              key={`selection-${active.id}`}
              rect={rect(active)}
              glide={!drag && !jumping}
              onResizeStart={(e, handle) => startDrag(e, active, handle)}
            />
          )}
          {drag && <Guides guides={drag.guides} />}
          {pad.grab && (
            <PaddingHandle grab={pad.grab} padding={frame.padding} />
          )}
        </div>
      </div>
    </main>
  );
}
