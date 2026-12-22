import type { Grab } from "@/hooks/use-padding-drag";
import type { Side } from "@/layout/padding";
import { GRAB_PX } from "@/layout/padding";
import type { Four } from "@/model/types";
import { SpacingHandle } from "./spacing-handle";

const EDGES = ["top", "right", "bottom", "left"] as const;
/** The label goes inward from the handle. */
const INWARD = ["below", "left", "above", "right"] as const;

interface Props {
  grab: Grab;
  padding: Four;
}

/** Where the padding of `side` is: left and right stop at top and bottom when those are shown too, so the corners aren't colored twice. */
function band(side: Side, padding: Four, sides: Side[]) {
  const p = `${padding[side]}px`;
  const shown = (s: Side) => (sides.includes(s) ? `${padding[s]}px` : 0);
  if (side % 2 === 0) return { [EDGES[side]]: 0, left: 0, right: 0, height: p };
  return { [EDGES[side]]: 0, top: shown(0), bottom: shown(2), width: p };
}

/** The padding of the sides that change, colored like the gap band of a snap, with a handle on the one under the pointer and its name and number. */
export function PaddingHandle({ grab: { side, sides, mid }, padding }: Props) {
  const p = padding[side];
  const edge = EDGES[side];
  // Left and right are dragged sideways, so their handle stands upright.
  const upright = side % 2 === 1;
  const along = upright ? "top" : "left";

  return (
    <div class="pointer-events-none absolute inset-0 z-2001 font-ui">
      {sides.map((s) => (
        <div
          key={s}
          class="absolute bg-guide/45"
          style={band(s, padding, sides)}
        />
      ))}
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
