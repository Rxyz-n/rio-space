import { Icon } from "@/components/ui/icon";
import { boundsOf } from "@/layout/place";
import type { Handle } from "@/layout/snap";
import type { Rect, Size } from "@/model/types";
import { clamp, clsx } from "@/utils";
import { px } from "@/utils/style";

/** Drawn at 12px, but 20px wide for the pointer. */
const CORNER =
  "z-1 size-3 border-2 border-accent bg-ink after:absolute after:-inset-1.5";
/** How far the edge handles reach past the card, px, and into it. Less into a Group, where its padding is dragged. */
const REACH = 10;
const GROUP_REACH = 3;
/** Resize handles: four edges, then four corners; corners sit on top of edges. */
const HANDLES: Record<Handle, string> = {
  n: "-top-2.5 left-0 w-full cursor-ns-resize",
  s: "-bottom-2.5 left-0 w-full cursor-ns-resize",
  e: "top-0 -right-2.5 h-full cursor-ew-resize",
  w: "top-0 -left-2.5 h-full cursor-ew-resize",
  ne: clsx(CORNER, "-top-1.5 -right-1.5 cursor-nesw-resize"),
  nw: clsx(CORNER, "-top-1.5 -left-1.5 cursor-nwse-resize"),
  se: clsx(CORNER, "-right-1.5 -bottom-1.5 cursor-nwse-resize"),
  sw: clsx(CORNER, "-bottom-1.5 -left-1.5 cursor-nesw-resize"),
};

interface Props {
  rect: Rect;
  /** Set for a Group: the size of the page, past which nothing can be grabbed. */
  page?: Size;
  /** A sticker locked to a card: a padlock instead of resize handles. */
  locked: boolean;
  onResizeStart: (e: PointerEvent, handle: Handle) => void;
}

/** Outline around the selected card, with its resize handles. */
export function Selection({ rect, page, locked, onResizeStart }: Props) {
  /** Size of an edge handle. What the edge of the page cuts off outside a Group is made up for inside it. */
  const thick = (handle: Handle) => {
    if (!page) return 2 * REACH;
    const { x, y, w, h } = rect;
    const room = { n: y, s: page.H - y - h, e: page.W - x - w, w: x }[handle]!;
    return REACH + clamp(REACH + GROUP_REACH - room, GROUP_REACH, REACH);
  };
  return (
    <div
      class="selection pointer-events-none absolute z-2000 outline-2 outline-accent"
      style={px(rect)}
    >
      {locked ? (
        <span
          class="absolute -top-2.5 -left-2.5 grid size-5 place-items-center rounded-full bg-accent text-on-accent [&_svg]:size-3"
          role="img"
          aria-label="Locked to a card"
        >
          <Icon name="lock" />
        </span>
      ) : (
        Object.entries(HANDLES).map(([h, place]) => (
          <div
            key={h}
            class={clsx("pointer-events-auto absolute touch-none", place)}
            style={
              h.length === 1
                ? {
                    [h === "n" || h === "s" ? "height" : "width"]:
                      `${thick(h)}px`,
                  }
                : undefined
            }
            onPointerDown={(e) => onResizeStart(e, h)}
          />
        ))
      )}
    </div>
  );
}

interface GroupProps {
  rects: Rect[];
  /** How far the group is being dragged: the outlines slide on their layers, as the cards do. */
  shift: { x: number; y: number };
}

/** Thin outlines around a group of selected cards, and one around them all. No resize handles: a group only moves. Each on a layer of its own: while a box drawn on the frame grows the group, they change without painting the cards under them again. */
export function GroupSelection({ rects, shift }: GroupProps) {
  const outline = (rect: Rect, width: string) => (
    <div
      class={clsx(
        "selection pointer-events-none absolute z-2000 outline-accent will-change-transform",
        width,
      )}
      style={{
        ...px(rect),
        transform: `translate(${shift.x}px, ${shift.y}px)`,
      }}
    />
  );
  return (
    <>
      {rects.map((r) => outline(r, "outline-1"))}
      {outline(boundsOf(rects), "outline-2")}
    </>
  );
}
