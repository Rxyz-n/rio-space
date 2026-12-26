import type { Grab } from "@/hooks/use-padding-drag";
import type { Side } from "@/layout/padding";
import { GRAB_PX } from "@/layout/padding";
import type { Four, Rect, Size } from "@/model/types";
import { Bands } from "./bands";
import { SpacingHandle } from "./spacing-handle";

const EDGES = ["top", "right", "bottom", "left"] as const;
/** The label goes inward from the handle. */
const INWARD = ["below", "left", "above", "right"] as const;

interface Props {
  grab: Grab;
  padding: Four;
  /** Of the page or Group. */
  size: Size;
}

/** Where the padding of `side` is. */
const band = (side: Side, padding: Four, { W, H }: Size): Rect => {
  const p = padding[side];
  return side % 2 === 0
    ? { x: 0, y: side === 0 ? 0 : H - p, w: W, h: p }
    : { x: side === 3 ? 0 : W - p, y: 0, w: p, h: H };
};

/** The padding of the sides that change, colored like the gap band of a snap, with a handle on the one under the pointer and its name and number. */
export function PaddingHandle({
  grab: { side, sides, mid },
  padding,
  size,
}: Props) {
  const p = padding[side];
  const edge = EDGES[side];
  // Left and right are dragged sideways, so their handle stands upright.
  const upright = side % 2 === 1;
  const along = upright ? "top" : "left";

  return (
    <div class="pointer-events-none absolute inset-0 z-2001 font-ui">
      <Bands rects={sides.map((s) => band(s, padding, size))} />
      {/* A point in the middle of the band, or near the edge when it is thin. */}
      <SpacingHandle
        at={{ [edge]: `${Math.max(p, GRAB_PX) / 2}px`, [along]: `${mid}px` }}
        upright={upright}
        label={INWARD[side]}
      >
        padding-{edge} {p}
      </SpacingHandle>
    </div>
  );
}
