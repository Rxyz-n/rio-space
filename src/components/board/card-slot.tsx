import { CardContent } from "@/components/cards/card-content";
import { CARD_NAMES } from "@/model/constants";
import type { Card, Rect } from "@/model/types";
import { clsx } from "@/utils";
import { cutPath, sidePath } from "@/utils/cut";
import { clipToBand, slantedBand } from "@/utils/slant";
import { cardCss, px } from "@/utils/style";
import { CutBorder, CutShadow } from "./cut-outline";
import { Fills } from "./fills";
import { ImageBorder } from "./image-border";
import { RgbBar, RgbGlow, RgbRing } from "./rgb-border";

const EDITABLE =
  "touch-none outline-none after:pointer-events-none after:absolute after:inset-0 after:outline-accent";

interface Props {
  card: Card;
  /** Where it is shown on screen, px. */
  rect: Rect;
  z: number;
  editing: boolean;
  dragging: boolean;
  onSelect: () => void;
  onDragStart: (e: PointerEvent) => void;
}

/** One card on the frame: position, look and content. */
export function CardSlot({
  card,
  rect,
  z,
  editing,
  dragging,
  onSelect,
  onDragStart,
}: Props) {
  const { border } = card.style;
  const lights = border.look === "rgb" || border.look === "bar";
  const framed = border.look === "image" && border.width > 0;
  const { cuts, radius, shadow } = card.style;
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
        side: band
          ? band.side(border.side)
          : sidePath(cuts, radius, rect.w, rect.h, border.side),
        w: rect.w,
        h: rect.h,
      }
    : undefined;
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
        editing && clsx(EDITABLE, "hover:after:outline"),
        dragging ? "dragging cursor-grabbing" : editing && "cursor-grab",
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
    >
      {lights && border.width > 0 && border.glow > 0 && (
        <RgbGlow card={card.style} outline={outline} />
      )}
      {path && shadow.opacity > 0 && (
        <CutShadow card={card.style} path={path} w={rect.w} h={rect.h} />
      )}
      <div
        class="pointer-events-auto absolute inset-0 overflow-clip has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
        style={{ ...cardCss(card.style, !!path), ...clip }}
      >
        <Fills fills={card.style.fills} />
        {border.look === "bar" && <RgbBar border={border} outline={outline} />}
        {card.style.blur > 0 && (
          <div class="pointer-events-none absolute inset-0 rounded-[inherit] border border-solid border-ink/16" />
        )}
        <div
          class={clsx(
            "absolute inset-0",
            card.style.overflow === "auto"
              ? "overflow-auto [scrollbar-width:thin]"
              : "overflow-clip",
          )}
          // Inside the frame, while the fills also go under it.
          style={
            framed
              ? { inset: `${(border.width * border.inset) / 100}px` }
              : undefined
          }
          inert={editing}
        >
          <div class="absolute inset-[var(--pt)_var(--pr)_var(--pb)_var(--pl)] flex flex-col [align-items:var(--ax)] [justify-content:var(--ay)] [container-type:size]">
            <CardContent card={card} />
          </div>
        </div>
      </div>
      {path && border.look === "solid" && border.width > 0 && (
        <CutBorder card={card.style} path={path} w={rect.w} h={rect.h} />
      )}
      <div class="pointer-events-none absolute inset-0" style={clip}>
        {border.look === "rgb" && border.width > 0 && (
          <RgbRing card={card.style} outline={outline} />
        )}
        {framed && <ImageBorder card={card.style} />}
      </div>
    </div>
  );
}
