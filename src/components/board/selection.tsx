import type { Handle } from "@/layout/snap";
import type { Rect } from "@/model/types";
import { clsx } from "@/utils";
import { px } from "@/utils/style";

/** Drawn at 12px, but 20px wide for the pointer. */
const CORNER =
  "z-1 size-3 rounded-full border-2 border-accent bg-ink after:absolute after:-inset-1.5";
/** Resize handles: four edges, then four corners; corners sit on top of edges. */
const HANDLES: Record<Handle, string> = {
  n: "-top-2.5 left-0 h-5 w-full cursor-ns-resize",
  s: "-bottom-2.5 left-0 h-5 w-full cursor-ns-resize",
  e: "top-0 -right-2.5 h-full w-5 cursor-ew-resize",
  w: "top-0 -left-2.5 h-full w-5 cursor-ew-resize",
  ne: clsx(CORNER, "-top-1.5 -right-1.5 cursor-nesw-resize"),
  nw: clsx(CORNER, "-top-1.5 -left-1.5 cursor-nwse-resize"),
  se: clsx(CORNER, "-right-1.5 -bottom-1.5 cursor-nwse-resize"),
  sw: clsx(CORNER, "-bottom-1.5 -left-1.5 cursor-nesw-resize"),
};

interface Props {
  rect: Rect;
  /** Slides to a new place together with the card. */
  glide: boolean;
  /** Its parts are being edited: steps back, and has no handles in the way of the parts. */
  faint: boolean;
  onResizeStart: (e: PointerEvent, handle: Handle) => void;
  /** On a handle, which can be over a part of the card. */
  onDblClick: (e: MouseEvent) => void;
}

/** Outline around the selected card, with its resize handles. */
export function Selection({
  rect,
  glide,
  faint,
  onResizeStart,
  onDblClick,
}: Props) {
  return (
    <div
      class={clsx(
        "pointer-events-none absolute z-2000",
        faint ? "outline outline-accent/50" : "outline-2 outline-accent",
        glide && "glide",
      )}
      style={px(rect)}
    >
      {!faint &&
        Object.entries(HANDLES).map(([h, place]) => (
          // biome-ignore lint/a11y/noStaticElementInteractions: only for the pointer; the panel does the same with the keyboard
          <div
            key={h}
            class={clsx("pointer-events-auto absolute touch-none", place)}
            onPointerDown={(e) => onResizeStart(e, h)}
            onDblClick={onDblClick}
          />
        ))}
    </div>
  );
}
