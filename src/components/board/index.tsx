import type { RefObject } from "preact";

import { useCardDrag } from "@/hooks/use-card-drag";
import { useHold } from "@/hooks/use-hold";
import { partAt, useHoveredPart } from "@/hooks/use-hovered-part";
import { scrollSize } from "@/layout/place";
import type { PartId } from "@/model/parts";
import type { Card, Doc } from "@/model/types";
import { modHeld } from "@/utils/shortcuts";
import { Background } from "./background";
import { CardSlot } from "./card-slot";
import { Guides } from "./guides";
import { Selection } from "./selection";

interface Props {
  doc: Doc;
  W: number;
  H: number;
  editing: boolean;
  selected: string | null;
  /** The parts of the selected card are being edited. */
  inspecting: boolean;
  /** The part picked on it. */
  part: PartId | null;
  /** The selected card jumps to its new place: it is being moved with the arrow keys or the properties panel. */
  jumping: boolean;
  scroller: RefObject<HTMLDivElement | null>;
  onSelect: (id: string | null) => void;
  /** A card was clicked. `part`: what is under the pointer, null between the parts. `direct`: goes to the part even when the card's parts aren't being edited yet. */
  onPick: (id: string, part: PartId | null, direct: boolean) => void;
  onHold: (id: string | null) => void;
}

export function Board({
  doc,
  W,
  H,
  editing,
  selected,
  inspecting,
  part,
  jumping,
  scroller,
  onSelect,
  onPick,
  onHold,
}: Props) {
  const { drag, startDrag } = useCardDrag({
    doc,
    W,
    H,
    scroller,
    onPress: (id, e, handle) => {
      onSelect(id);
      // Already here, not on release: the panel of the whole card would show in between.
      const part = !handle && modHeld(e) && partAt(e, id);
      if (part) onPick(id, part, true);
    },
    onClick: (id, e) => onPick(id, partAt(e, id), modHeld(e)),
  });
  const hovered = useHoveredPart(editing, inspecting ? selected : null);
  const startHold = useHold({ cards: doc.cards, editing, onHold, startDrag });
  const { frame, cards } = doc;

  const area = scrollSize(drag ? [...cards, drag.reach] : cards, frame, {
    W,
    H,
  });
  const active = editing ? cards.find((c) => c.id === selected) : undefined;
  const rect = (c: Card) => (drag?.id === c.id ? drag.rect : c);

  return (
    <main class="fixed inset-0 h-screen w-screen select-none">
      <Background fills={frame.fills} />
      <div
        ref={scroller}
        class="absolute inset-0 overflow-auto [scrollbar-width:thin]"
        onPointerDown={(e) => {
          // The content covers everything, so a press on the scroller itself means the scrollbar was pressed.
          if (e.target === e.currentTarget) return;
          if (editing) onSelect(null);
          else startHold(e);
        }}
      >
        <div
          class="relative overflow-clip"
          // 100%, not the window's size: one scrollbar takes room, which would bring up the other one.
          style={{
            width: area.W > W ? `${area.W}px` : "100%",
            height: area.H > H ? `${area.H}px` : "100%",
          }}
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
              picked={c.id === selected ? part : null}
              hovered={!drag && hovered?.card === c.id ? hovered.part : null}
              onSelect={() => onSelect(c.id)}
              onDblClick={(e) => onPick(c.id, partAt(e, c.id), true)}
              onDragStart={(e) => startDrag(e, c, null)}
            />
          ))}
          {active && (
            <Selection
              key={`selection-${active.id}`}
              rect={rect(active)}
              glide={!drag && !jumping}
              faint={inspecting}
              onResizeStart={(e, handle) => startDrag(e, active, handle)}
              onDblClick={(e) => onPick(active.id, partAt(e, active.id), true)}
            />
          )}
          {drag && <Guides guides={drag.guides} />}
        </div>
      </div>
    </main>
  );
}
