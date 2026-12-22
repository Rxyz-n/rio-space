import type { ComponentChildren, CSSProperties } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";

import { clamp, clsx } from "@/utils";

/** Between the handle and its label, and between the label and the edge of the window. */
const GAP = 8;

interface Props {
  /** Where the middle of the handle is, in the frame. */
  at: CSSProperties;
  /** Stands upright, for spacing dragged sideways. */
  upright: boolean;
  /** Which side of the handle the label goes. */
  label: "above" | "right" | "below" | "left";
  children: ComponentChildren;
}

/** The handle on a padding or gap being dragged, with its name and number. */
export function SpacingHandle({ at, upright, label: side, children }: Props) {
  const point = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);

  // A popover, or the toolbar and the panel would cover it.
  useLayoutEffect(() => {
    const el = label.current!;
    if (!el.matches(":popover-open")) el.showPopover();
    const { x, y } = point.current!.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = el;
    const [left, top] = {
      above: [x - w / 2, y - GAP - h],
      right: [x + GAP, y - h / 2],
      below: [x - w / 2, y + GAP],
      left: [x - GAP - w, y - h / 2],
    }[side];
    el.style.left = `${clamp(left, GAP, innerWidth - w - GAP)}px`;
    el.style.top = `${clamp(top, GAP, innerHeight - h - GAP)}px`;
  });

  return (
    <div ref={point} class="absolute" style={at}>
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
        {children}
      </div>
    </div>
  );
}
