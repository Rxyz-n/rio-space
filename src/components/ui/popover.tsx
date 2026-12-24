import type { ComponentChildren } from "preact";
import { useEffect, useId, useRef } from "preact/hooks";

import { clsx } from "@/utils";
import { SURFACE } from "./surface";

/** Space between the button and the popover. */
const GAP = 6;
/** Smallest size of one that opens under a box, px. */
const MIN_UNDER = { w: 280, h: 240 };

interface Props {
  /** Full name, for screen readers and the tooltip. */
  label: string;
  /** What the button shows. */
  trigger: ComponentChildren;
  /** Classes of the button. */
  triggerClass: string;
  pressed?: boolean;
  /** Layout classes for the inside. */
  class: string;
  /** Opens beside the floating box the button is in (the properties panel, another popover), level with the button's field, instead of under or above the button. */
  beside?: boolean;
  /** Selector of a box the button is in: opens under or above that box, as wide as it, instead of the button. */
  under?: string;
  onOpen?: () => void;
  /** Receives a function that closes the popover. */
  children: (close: () => void) => ComponentChildren;
}

/** A button that opens a small floating box next to it, on the side with more room. The browser closes it on Esc or a click outside; scrolling outside closes it too. */
export function Popover({
  label,
  trigger,
  triggerClass,
  pressed,
  class: inner,
  beside,
  under,
  onOpen,
  children,
}: Props) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // Its place is only worked out on opening, so it would stay behind when the button scrolls away.
  useEffect(() => {
    const onScroll = (e: Event) => {
      // Missing once removed from the page: effects are only cleaned up a moment later.
      if (!box.current?.contains(e.target as Node)) box.current?.hidePopover();
    };
    // Scroll events don't bubble, but they can be caught on the way down.
    document.addEventListener("scroll", onScroll, true);
    return () => document.removeEventListener("scroll", onScroll, true);
  }, []);
  return (
    <>
      <button
        ref={button}
        type="button"
        class={triggerClass}
        title={label}
        aria-label={label}
        aria-pressed={pressed}
        popovertarget={id}
      >
        {trigger}
      </button>
      <div
        ref={box}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={label}
        class={clsx(
          SURFACE,
          "pop inset-auto m-0 overscroll-contain text-start font-normal shadow-xl shadow-shade/40",
          inner,
        )}
        // Pressing and holding in here must not reach the card, which would start editing the page.
        onPointerDown={(e) => e.stopPropagation()}
        onBeforeToggle={(e) => {
          if (e.newState !== "open") return;
          const host = under && button.current!.closest(under);
          const r = (host || button.current!).getBoundingClientRect();
          const { style } = e.currentTarget;
          if (beside) {
            const panel =
              button.current!.closest(".panel")?.getBoundingClientRect() ?? r;
            const top =
              button.current!.closest(".field")?.getBoundingClientRect().top ??
              r.top;
            const toLeft = panel.left > innerWidth - panel.right;
            style.top = `${top}px`;
            style.bottom = "auto";
            style.left = toLeft ? "auto" : `${panel.right + GAP}px`;
            style.right = toLeft
              ? `${innerWidth - panel.left + GAP}px`
              : "auto";
            // 100% is its own height: it moves up only as far as it needs to fit.
            style.translate = `0 min(0px, 100vh - ${GAP}px - ${top}px - 100%)`;
            style.transformOrigin = `top ${toLeft ? "right" : "left"}`;
          } else if (host) {
            const w = Math.max(r.width, MIN_UNDER.w);
            const roomBelow = innerHeight - r.bottom;
            const below = roomBelow > r.top;
            // Over the box itself when there is little room on both sides.
            const h = Math.max(
              Math.max(roomBelow, r.top) - 2 * GAP,
              MIN_UNDER.h,
            );
            style.width = `${w}px`;
            style.maxHeight = `${h}px`;
            style.left = `${Math.max(GAP, Math.min(r.left, innerWidth - GAP - w))}px`;
            style.top = below
              ? `${Math.min(r.bottom + GAP, innerHeight - GAP - h)}px`
              : "auto";
            style.bottom = below
              ? "auto"
              : `${Math.min(innerHeight - r.top + GAP, innerHeight - GAP - h)}px`;
            style.transformOrigin = below ? "top" : "bottom";
          } else {
            const below = r.top < innerHeight / 2;
            const toRight = r.left < innerWidth / 2;
            style.top = below ? `${r.bottom + GAP}px` : "auto";
            style.bottom = below ? "auto" : `${innerHeight - r.top + GAP}px`;
            style.left = toRight ? `${r.left}px` : "auto";
            style.right = toRight ? "auto" : `${innerWidth - r.right}px`;
            style.transformOrigin = `${below ? "top" : "bottom"} ${toRight ? "left" : "right"}`;
          }
          onOpen?.();
        }}
      >
        {children(() => box.current!.hidePopover())}
      </div>
    </>
  );
}

interface ItemProps {
  /** For a choice: whether it is the current one. */
  pressed?: boolean;
  onClick: () => void;
  children: ComponentChildren;
}

/** One row of a popover that lists actions or choices. */
export const PopoverItem = ({ pressed, onClick, children }: ItemProps) => (
  <button
    type="button"
    class="flex h-7 w-full min-w-28 cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2 outline-none hover:bg-field focus-visible:bg-field active:bg-line aria-pressed:bg-field"
    aria-pressed={pressed}
    onClick={onClick}
  >
    {children}
  </button>
);
