import type { RefObject } from "preact";
import { useRef, useState } from "preact/hooks";

import { Pet } from "@/components/widgets/pet";
import { useCardDrag } from "@/hooks/use-card-drag";
import { useGapDrag } from "@/hooks/use-gap-drag";
import { useHold } from "@/hooks/use-hold";
import { useMarquee } from "@/hooks/use-marquee";
import { usePaddingDrag } from "@/hooks/use-padding-drag";
import type { Spot } from "@/hooks/use-spacing-drag";
import { overlaps, scrollSize } from "@/layout/place";
import type { Place } from "@/model/group";
import { insideGroup, onPage, pageCards, placeOf } from "@/model/group";
import { freeCards, lockedRect, lockOf } from "@/model/lock";
import { withPalette } from "@/model/palette";
import type { Card, Doc, Rect } from "@/model/types";
import { clsx } from "@/utils";
import { borderRoom, paletteCss, px } from "@/utils/style";
import { Background } from "./background";
import { Bands } from "./bands";
import { CardSlot } from "./card-slot";
import { EffectLayer } from "./effect-layer";
import { EmptyGroup } from "./empty-group";
import { FrameBorder } from "./frame-border";
import { GapHandle, gapBands } from "./gap-handle";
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
  /** A card to point out, outlined. So is a Group that cards are dragged into. */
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
    W,
    H,
    scroller,
    selected,
    onSelect,
  });
  const { frame, palette } = doc;
  /** Dragged cards already show in the place they would be dropped in. */
  const all = drag?.cards ?? doc.cards;
  // Cards in a Group are drawn by it: for the page, a Group is one card.
  const cards = pageCards(all);
  const startHold = useHold({ cards, onHold, startDrag });
  const content = useRef<HTMLDivElement>(null);
  const chosen = editing ? all.filter((c) => selected.includes(c.id)) : [];
  const active = chosen.length === 1 ? chosen[0] : undefined;
  /** Where the selected cards are: the page or a Group, which is then open. */
  const place = placeOf(doc, chosen[0]?.group ?? null, { W, H });
  /** Where the pointer is in the page or a Group. */
  const pointIn = ({ x, y }: Place, e: MouseEvent): Rect => {
    const r = content.current!.getBoundingClientRect();
    return { x: e.clientX - r.left - x, y: e.clientY - r.top - y, w: 0, h: 0 };
  };
  const cardAt = (group: string, point: Rect) =>
    doc.cards.findLast((c) => c.group === group && overlaps(c, point));
  /** For dragging padding and gaps: those of the page, or of the Group that is selected or open. In any other Group, a press drags the Group. */
  const spotAt = (e: PointerEvent): Spot | null => {
    const box = content.current!;
    if (e.target === box) {
      // As large as all that can be scrolled to.
      const size = { W: box.clientWidth, H: box.clientHeight };
      const page = placeOf(doc, null, size);
      return { place: page, ...pointIn(page, e) };
    }
    const group = active?.type === "group" ? active.id : place.group;
    const slot = (e.target as Element).closest<HTMLElement>("[data-id]");
    if (!group || slot?.dataset.id !== group) return null;
    const inside = placeOf(doc, group, { W, H });
    const point = pointIn(inside, e);
    const area = { x: 0, y: 0, w: inside.W, h: inside.H };
    // Its cards only take the pointer themselves while it is open.
    return cardAt(group, point) || !overlaps(area, point)
      ? null
      : { place: inside, ...point };
  };
  const selectPlace = (group: string | null) => onSelect(group ? [group] : []);
  const pad = usePaddingDrag(spotAt, editing, selectPlace);
  const gap = useGapDrag(spotAt, doc.cards, editing, selectPlace);
  // The padding comes first where both are under the pointer.
  const gapGrab = pad.grab ? null : gap.grab;
  // Left and right padding, and gaps between cards side by side, are dragged sideways.
  const sideways = pad.grab
    ? pad.grab.side % 2 === 1
    : gapGrab?.seam.axis === "x";
  const grabbed = pad.grab ?? gapGrab;
  /** Where the padding or gap under the pointer is. */
  const spaced = placeOf(doc, grabbed?.place.group ?? null, { W, H });
  const { marquee, startMarquee } = useMarquee({ cards, selected, onSelect });

  const area = scrollSize(drag ? [...cards, drag.reach] : cards, frame, {
    W,
    H,
  });
  /** Where a card is shown, on the page or in its Group: a stuck sticker slides with its card, and with the Group that one is in. */
  const rect = (c: Card): Rect => {
    if (!drag) return c;
    const lock = lockOf(c);
    const card = lock && all.find((o) => o.id === lock.card);
    return card && [card.id, card.group].some((id) => id && drag.rects.has(id))
      ? lockedRect(c, lock, pageRect(card))
      : (drag.rects.get(c.id) ?? c);
  };
  const pageRect = (c: Card): Rect => {
    const group = all.find((o) => o.id === c.group);
    return onPage(rect(c), group && { ...group, ...rect(group) });
  };
  /** The bands over gaps and padding to show on the page, or in a Group. */
  const bandsIn = (group: string | null): Rect[] => {
    const guides = (drag?.guides ?? []).filter((g) => g.kind === "gap");
    const resized = active && active.id === group;
    const corner = resized && insideGroup({ ...active, ...rect(active) });
    return [
      ...(gapGrab && gapGrab.place.group === group && spaced.group === group
        ? gapBands(
            gapGrab,
            freeCards(doc.cards, group),
            spaced,
            group ? spaced : area,
          )
        : []),
      ...guides
        .filter((g) => !g.inside && place.group === group)
        .map((g) => g.rect),
      ...(corner
        ? guides
            .filter((g) => g.inside)
            .map(({ rect: r }) => ({
              ...r,
              x: r.x - corner.x,
              y: r.y - corner.y,
            }))
        : []),
    ];
  };
  /** With its Auto colors taken from the page. */
  const colored = (c: Card): Card => ({
    ...c,
    style: withPalette(c.style, palette),
  });
  /** While a card to lock to is chosen: the one under the pointer. */
  const [hovered, setHovered] = useState<string | null>(null);
  const pointed = marked ?? (locking ? hovered : (drag?.into ?? null));
  const pointedOut =
    editing && all.find((c) => c.id === pointed && c.type !== "sticker");
  /** A double click on a Group selects the card under the pointer. */
  const openGroup = (e: MouseEvent, group: Card) => {
    if (e.shiftKey || locking) return;
    const inside = placeOf(doc, group.id, { W, H });
    const hit = cardAt(group.id, pointIn(inside, e));
    if (hit) onSelect([hit.id]);
  };
  const slot = (c: Card, i: number) => (
    <CardSlot
      key={c.id}
      card={colored(c)}
      rect={rect(c)}
      z={i + 1}
      editing={editing}
      dragging={rect(c) !== c}
      open={place.group === c.id}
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
      onDblClick={
        c.type === "group" ? (e: MouseEvent) => openGroup(e, c) : undefined
      }
    >
      {c.type === "group" && (
        <>
          <Bands rects={bandsIn(c.id)} />
          {editing && !all.some((o) => o.group === c.id) && <EmptyGroup />}
          {all.filter((o) => o.group === c.id).map(slot)}
        </>
      )}
    </CardSlot>
  );

  return (
    <main
      class="fixed inset-0 h-screen w-screen select-none"
      style={paletteCss(palette)}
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
          if (e.button !== 0 || e.target === e.currentTarget || locking) return;
          if (editing) startMarquee(e, content.current!);
          else startHold(e);
        }}
      >
        <div
          ref={content}
          class={clsx(
            "relative overflow-clip",
            // Also over a Group, which has a cursor of its own.
            !!grabbed &&
              (sideways
                ? "cursor-ew-resize [&_.slot]:cursor-ew-resize"
                : "cursor-ns-resize [&_.slot]:cursor-ns-resize"),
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
          // Before the Group they may be in, which a press would drag.
          onPointerDownCapture={(e) =>
            !locking && (pad.onPointerDown(e) || gap.onPointerDown(e))
          }
        >
          <Bands rects={bandsIn(null)} />
          {cards.map(slot)}
          {cards
            .filter((c) => c.type === "pet")
            .map((c) => (
              <Pet
                key={c.id}
                id={c.id}
                cards={cards.map((other) =>
                  colored({ ...other, ...rect(other) }),
                )}
                scroller={scroller}
                z={cards.length + 1}
                editing={editing}
              />
            ))}
          {/* From the corner of the Group the selected cards are in: drawn here, so it doesn't cut them off. */}
          <div
            class="absolute"
            style={{ left: `${place.x}px`, top: `${place.y}px` }}
          >
            {active && (
              <Selection
                key={`selection-${active.id}`}
                rect={rect(active)}
                page={active.type === "group" ? area : undefined}
                locked={!!lockOf(active)}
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
            {drag && <Guides guides={drag.guides} />}
          </div>
          {pointedOut && (
            <div
              class="pointer-events-none absolute z-2000 outline-2 outline-dashed outline-accent"
              style={px(pageRect(pointedOut))}
            />
          )}
          {marquee && (
            <div
              // On a layer of its own, so growing it doesn't paint the cards under it again.
              class="pointer-events-none absolute z-2000 border border-solid border-accent bg-accent/10 will-change-transform"
              style={px(marquee)}
            />
          )}
          {/* Its Group may have just been deleted. */}
          {grabbed?.place.group === spaced.group && (
            <div
              class="pointer-events-none absolute"
              style={
                spaced.group
                  ? px({ x: spaced.x, y: spaced.y, w: spaced.W, h: spaced.H })
                  : { inset: 0 }
              }
            >
              {pad.grab && (
                <PaddingHandle
                  grab={pad.grab}
                  padding={spaced.padding}
                  size={spaced.group ? spaced : area}
                />
              )}
              {gapGrab && (
                <GapHandle
                  grab={gapGrab}
                  cards={freeCards(doc.cards, spaced.group)}
                  place={spaced}
                />
              )}
            </div>
          )}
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
