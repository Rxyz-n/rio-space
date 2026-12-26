import type { ComponentChildren } from "preact";

import { Sticker } from "@/components/widgets/sticker";
import { CARD_NAMES } from "@/model/constants";
import { groupRoom } from "@/model/group";
import type {
  Border,
  Bordered,
  BorderSide,
  Card,
  Cut,
  Four,
  Rect,
} from "@/model/types";
import { clsx } from "@/utils";
import { cutPath, sidePath, uncutRadius } from "@/utils/cut";
import { clipToBand, slantedBand } from "@/utils/slant";
import { borderRoom, cardCss, labelRoom, px } from "@/utils/style";
import { BorderGlow, BorderLayer } from "./border-layer";
import { CardContent } from "./card-content";
import { CardLabel } from "./card-label";
import { EffectLayer } from "./effect-layer";
import { Fills } from "./fills";
import { BevelRim, DropShadow, InnerShadow } from "./shadow-layer";

const EDITABLE =
  "touch-none outline-none after:pointer-events-none after:absolute after:inset-0 after:outline-accent";

/** Size of a note's folded corner, px. */
const FOLD = 30;
const FOLD_CUT: Cut = { type: "corner", corner: "bottomRight", size: FOLD };

interface Props {
  card: Card;
  /** The cards in it, when it is a Group. */
  children?: ComponentChildren;
  /** Whether it is a Group with a card in it selected: its cards then take the pointer. */
  open?: boolean;
  /** Where it is shown on screen, px. */
  rect: Rect;
  z: number;
  editing: boolean;
  dragging: boolean;
  /** Set while a card is being chosen for a sticker to lock to: whether this one can be. */
  lockable?: boolean;
  onSelect: () => void;
  onDragStart: (e: PointerEvent) => void;
  onDblClick?: (e: MouseEvent) => void;
  /** Starts editing the page, with this card selected. */
  onEdit: () => void;
}

/** One card on the frame: position, look and content. */
export function CardSlot({
  card,
  children,
  open = false,
  rect,
  z,
  editing,
  dragging,
  lockable,
  onSelect,
  onDragStart,
  onDblClick,
  onEdit,
}: Props) {
  const { opacity, effect } = card.style;
  const borders = card.style.borders.filter((b) => b.visible);
  // Borders and cuts are the user's own edges, which a fold would spoil.
  const folded =
    card.type === "note" &&
    !borders.length &&
    !card.style.cuts.length &&
    Math.min(rect.w, rect.h) >= 100;
  const cuts = folded ? [FOLD_CUT] : card.style.cuts;
  // The fold is drawn for a sharp cut.
  const radius = card.style.radius.map((r, i) =>
    folded && i === 2 ? 0 : r,
  ) as Four;
  const shadows = card.style.shadows.filter((s) => s.visible);
  // A slanted marquee's band, cut where the card would be.
  const band =
    card.type === "marquee"
      ? slantedBand(card.data.slant, card.style, rect.w, rect.h)
      : null;
  const cutOutline =
    band || cuts.length ? cutPath(cuts, radius, rect.w, rect.h) : "";
  const path = band ? clipToBand(cutOutline, band.corners) : cutOutline;
  const outline = path
    ? {
        path,
        edge: band
          ? band.side
          : (side: BorderSide) => sidePath(cuts, radius, rect.w, rect.h, side),
        w: rect.w,
        h: rect.h,
      }
    : undefined;
  const box = path ? uncutRadius(cuts, radius, rect.w, rect.h) : radius;
  const room = borderRoom(borders);
  // A slanted band has no edge for it to follow.
  const label = band ? 0 : labelRoom(card);
  const layer = (border: Border): Bordered => ({ border, radius, opacity });
  // Shadows inside the card follow its outline, cut or not.
  const shape = path || cutPath(cuts, radius, rect.w, rect.h);
  const size = { path: shape, w: rect.w, h: rect.h };
  // Also cuts what goes along the edges without following the outline: a picture frame.
  const clip = path ? { clipPath: `path("${path}")` } : undefined;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only interactive while editing, when it has role="button"
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-label is only set while editing, together with role="button"
    <div
      data-id={card.id}
      class={clsx(
        // Only the box catches the pointer, not what is cut off by its rounded corners.
        "slot pointer-events-none absolute",
        editing &&
          clsx(
            EDITABLE,
            // While a card to lock to is chosen, the board points out the one under the pointer instead.
            lockable === undefined &&
              // Not around a Group while the pointer is on a card in it.
              "hover:not-has-[.slot:hover]:after:outline",
          ),
        lockable !== undefined
          ? lockable
            ? "cursor-pointer"
            : "cursor-not-allowed"
          : dragging
            ? "dragging cursor-grabbing"
            : editing && "cursor-grab",
      )}
      style={{
        ...px(dragging ? { ...rect, x: card.x, y: card.y } : rect),
        // While dragged it slides on a layer of its own instead: moving it by left and top would paint it again at every step, which lags with many cards.
        ...(dragging && {
          transform: `translate(${rect.x - card.x}px, ${rect.y - card.y}px)`,
          willChange: "transform",
        }),
        zIndex: z,
      }}
      tabIndex={editing ? 0 : undefined}
      role={editing ? "button" : undefined}
      aria-label={editing ? CARD_NAMES[card.type] : undefined}
      // Only from the keyboard: a press is handled by the drag, and may be adding the card to a group.
      onFocus={(e) =>
        editing && e.currentTarget.matches(":focus-visible") && onSelect()
      }
      onPointerDown={editing ? onDragStart : undefined}
      onDblClick={editing ? onDblClick : undefined}
    >
      {card.type === "sticker" ? (
        // Only its box catches the pointer, as for other cards.
        <>
          <div class="pointer-events-auto absolute inset-0" />
          <Sticker card={card} w={rect.w} h={rect.h} />
        </>
      ) : (
        <>
          {borders.map(
            (b, i) =>
              b.look === "rgb" &&
              b.glow > 0 && (
                <BorderGlow key={i} card={layer(b)} outline={outline} />
              ),
          )}
          {path &&
            shadows.map(
              (s, i) =>
                s.type === "drop" && (
                  <DropShadow key={i} shadow={s} {...size} opacity={opacity} />
                ),
            )}
          <div
            class={clsx(
              "pointer-events-auto absolute inset-0 overflow-clip",
              // In a Group, the card with the focus shows it.
              card.type !== "group" &&
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
            )}
            style={{
              ...cardCss({ ...card.style, radius: box }, !!path),
              ...clip,
            }}
          >
            <Fills fills={card.style.fills} />
            {!effect.over && (
              <EffectLayer effect={effect} w={rect.w} h={rect.h} />
            )}
            {shadows.map((s, i) =>
              s.type === "inner" ? (
                <InnerShadow key={i} shadow={s} {...size} />
              ) : (
                s.type === "bevel" && <BevelRim key={i} shadow={s} {...size} />
              ),
            )}
            {card.style.blur > 0 && (
              <div class="pointer-events-none absolute inset-0 rounded-[inherit] border border-solid border-current/(--soft)" />
            )}
            {label > 0 && (
              <CardLabel card={card} rect={rect} room={room} height={label} />
            )}
            {card.type === "group" ? (
              <div
                // Isolated, so its border and what is over it stay above the cards.
                class="absolute isolate overflow-clip"
                style={{
                  inset: groupRoom(card)
                    .map((n) => `${n}px`)
                    .join(" "),
                }}
                inert={editing && !open}
              >
                {children}
              </div>
            ) : (
              <div
                class={clsx(
                  "absolute inset-0",
                  card.style.overflow === "auto"
                    ? "overflow-auto [scrollbar-width:thin]"
                    : "overflow-clip",
                )}
                // Inside the borders, while the fills also go under them.
                style={{
                  inset: room.map((n, i) => `${i ? n : n + label}px`).join(" "),
                }}
                inert={editing}
              >
                <div class="absolute inset-[var(--pt)_var(--pr)_var(--pb)_var(--pl)] flex flex-col [align-items:var(--ax)] [justify-content:var(--ay)] [container-type:size]">
                  <CardContent card={card} onEdit={onEdit} />
                </div>
              </div>
            )}
            {folded && (
              <div
                class="pointer-events-none absolute right-0 bottom-0 rounded-tl-lg bg-[color-mix(in_srgb,var(--card-accent)_var(--edge),var(--page-card))]"
                style={{ width: `${FOLD}px`, height: `${FOLD}px` }}
              />
            )}
            {effect.over && (
              <EffectLayer effect={effect} w={rect.w} h={rect.h} />
            )}
          </div>
          <div class="pointer-events-none absolute inset-0" style={clip}>
            {borders.map((b, i) => (
              <BorderLayer key={i} card={layer(b)} outline={outline} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
