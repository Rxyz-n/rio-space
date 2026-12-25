import { useLayoutEffect, useRef } from "preact/hooks";

import { PAGE_COLORS } from "@/components/shared/styles";
import { clamp, clsx } from "@/utils";

/** Space between the icon and its name, and between the name and the edge of the window. */
const GAP = 8;

interface Props {
  name: string;
  /** The icon it belongs to. */
  icon: HTMLElement;
  /** Beside the icon, not above it, where another icon would be covered. */
  beside: boolean;
}

/** The name of an icon, shown while the pointer is on it. A popover, or the card would cut it off. */
export function NameTip({ name, icon, beside }: Props) {
  const tip = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = tip.current!;
    el.showPopover();
    const r = icon.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = el;
    const right = r.right + GAP;
    const above = r.top - GAP - h;
    const [left, top] = beside
      ? [
          right + w + GAP <= innerWidth ? right : r.left - GAP - w,
          r.top + (r.height - h) / 2,
        ]
      : [r.left + (r.width - w) / 2, above >= GAP ? above : r.bottom + GAP];
    el.style.left = `${clamp(left, GAP, Math.max(GAP, innerWidth - w - GAP))}px`;
    el.style.top = `${top}px`;
  }, [name, icon, beside]);
  return (
    <span
      ref={tip}
      popover="manual"
      // The icon's link has the same name already.
      aria-hidden="true"
      // Gone once the page is being edited, which makes the card inert.
      class={clsx(
        "pointer-events-none fixed inset-auto m-0 max-w-60 truncate rounded-md border border-solid border-line bg-panel px-2 py-1 font-ui text-xs/[1.4] font-normal text-ink shadow-md shadow-shade/40 in-[[inert]]:hidden",
        PAGE_COLORS,
      )}
    >
      {name}
    </span>
  );
}
