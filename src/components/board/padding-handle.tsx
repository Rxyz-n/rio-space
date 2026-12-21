import { useLayoutEffect, useRef } from "preact/hooks";

import type { Grab } from "@/hooks/use-padding-drag";
import type { Side } from "@/layout/padding";
import { GRAB_PX } from "@/layout/padding";
import type { Four } from "@/model/types";
import { clamp, clsx } from "@/utils";

const EDGES = ["top", "right", "bottom", "left"] as const;
/** Between the handle and its label, and between the label and the edge of the window. */
const GAP = 8;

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
  const point = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);

  // Inward from the handle. A popover, or the toolbar and the panel would cover it.
  useLayoutEffect(() => {
    const el = label.current!;
    if (!el.matches(":popover-open")) el.showPopover();
    const { x, y } = point.current!.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = el;
    const [left, top] = [
      [x - w / 2, y + GAP],
      [x - GAP - w, y - h / 2],
      [x - w / 2, y - GAP - h],
      [x + GAP, y - h / 2],
    ][side];
    el.style.left = `${clamp(left, GAP, innerWidth - w - GAP)}px`;
    el.style.top = `${clamp(top, GAP, innerHeight - h - GAP)}px`;
  });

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
      <div
        ref={point}
        class="absolute"
        style={{ [edge]: `${Math.max(p, GRAB_PX) / 2}px`, [along]: `${mid}px` }}
      >
        <div
          class={clsx(
            "absolute -translate-1/2 rounded-full bg-guide outline outline-ink",
            upright ? "h-5 w-0.5" : "h-0.5 w-5",
          )}
        />
        <div
          ref={label}
          popover="manual"
          class="pointer-events-none fixed inset-auto m-0 rounded-sm border-0 bg-guide px-1 py-0 font-ui text-[11px] leading-4 font-semibold whitespace-nowrap text-shade tabular-nums"
        >
          padding-{edge} {p}
        </div>
      </div>
    </div>
  );
}
