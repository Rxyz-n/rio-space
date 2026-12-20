import { CardContent } from "@/components/cards/card-content";
import { PartMarks } from "@/components/cards/part";
import { CARD_NAMES } from "@/model/constants";
import type { PartId } from "@/model/parts";
import type { Card, Rect } from "@/model/types";
import { clsx } from "@/utils";
import { cardCss, px } from "@/utils/style";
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
  /** Slides to a new place. Off while moved by keyboard or from the properties panel, or it would lag behind. */
  glide: boolean;
  /** The part of its widget being edited, and the one a click would pick. */
  picked: PartId | null;
  hovered: PartId | null;
  onSelect: () => void;
  onDragStart: (e: PointerEvent) => void;
  onDblClick: (e: MouseEvent) => void;
}

/** One card on the frame: position, look and content. */
export function CardSlot({
  card,
  rect,
  z,
  editing,
  dragging,
  glide,
  picked,
  hovered,
  onSelect,
  onDragStart,
  onDblClick,
}: Props) {
  const { border } = card.style;
  const lights = border.look === "rgb" || border.look === "bar";
  const framed = border.look === "image" && border.width > 0;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only interactive while editing, when it has role="button"
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-label is only set while editing, together with role="button"
    <div
      data-id={card.id}
      class={clsx(
        // Only the box catches the pointer, not what is cut off by its rounded corners.
        "slot pointer-events-none absolute",
        editing && clsx(EDITABLE, "hover:after:outline"),
        dragging
          ? "dragging cursor-grabbing opacity-85"
          : editing && clsx("cursor-grab", glide && "glide"),
      )}
      style={{ ...px(rect), zIndex: z }}
      tabIndex={editing ? 0 : undefined}
      role={editing ? "button" : undefined}
      aria-label={editing ? CARD_NAMES[card.type] : undefined}
      onFocus={() => editing && onSelect()}
      onPointerDown={editing ? onDragStart : undefined}
      onDblClick={editing ? onDblClick : undefined}
    >
      {lights && border.width > 0 && border.glow > 0 && (
        <RgbGlow card={card.style} />
      )}
      <div
        class="pointer-events-auto absolute inset-0 overflow-clip has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
        style={cardCss(card.style)}
      >
        <Fills fills={card.style.fills} />
        {border.look === "bar" && <RgbBar border={border} />}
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
            <PartMarks.Provider value={{ picked, hovered }}>
              <CardContent card={card} />
            </PartMarks.Provider>
          </div>
        </div>
      </div>
      {border.look === "rgb" && border.width > 0 && (
        <RgbRing card={card.style} />
      )}
      {framed && <ImageBorder card={card.style} />}
    </div>
  );
}
