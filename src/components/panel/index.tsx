import type {
  ComponentChildren,
  TargetedKeyboardEvent,
  TargetedPointerEvent,
} from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";

import { IconButton } from "@/components/ui/icon-button";
import { Separator } from "@/components/ui/separator";
import { SURFACE } from "@/components/ui/surface";
import { trackPointer } from "@/components/ui/track-pointer";
import { useUi } from "@/hooks/use-ui";
import { holdDrag } from "@/store";
import { clamp, clsx } from "@/utils";
import { isShortcut, SHORTCUTS, shortcutText } from "@/utils/shortcuts";

const WIDTH = 272;
/** Space always kept between the panel and the bottom of the window, same as the toolbar's. */
const GAP = 16;
/** Tallest the panel can be; the rest of the window is room to move it up and down. */
const MAX_HEIGHT = "70vh";
/** How far one arrow key press moves the panel. */
const KEY_PX = 16;
/** Height of the title row, which is all that shows while collapsed. */
const HEADER = 36;

interface Props {
  title: string;
  children: ComponentChildren;
}

/** Floating properties panel: moved by its title (drag or arrow keys), collapsible, remembers its place, always fully inside the window. */
export function Panel({ title, children }: Props) {
  // Measured from the right edge, where the toggle button is.
  const [state, setState] = useUi("panel", {
    right: 16,
    top: 16,
    collapsed: false,
  });
  const { right, top, collapsed } = state;
  const update = (patch: Partial<typeof state>) =>
    setState({ ...state, ...patch });

  /** Set while something in the panel is dragged: the selected card's outline hides, so its edges and shadow show. */
  const [dragging, setDragging] = useState(false);

  const toggleButton = useRef<HTMLButtonElement>(null);
  const byKeyboard = useRef(false);
  /** Set when the shortcut toggles the panel: it changes at once, since a key pressed often must not wait for motion. */
  const instant = useRef(false);
  const toggle = (byShortcut = false) => {
    instant.current = byShortcut;
    // Only from inside the panel: the shortcut leaves the focus on a card where it is.
    byKeyboard.current = !!document.activeElement?.matches(
      ".panel :focus-visible",
    );
    update(
      collapsed
        ? { collapsed: false }
        : // A tall panel may sit higher than `top`; keep the header where it is.
          {
            collapsed: true,
            top: panel.current!.getBoundingClientRect().top,
          },
    );
  };
  // What had the focus may go away: focus moves to the toggle button. Not after a mouse click, since keys pressed in the panel don't move the card.
  useLayoutEffect(() => {
    if (byKeyboard.current) toggleButton.current!.focus();
    byKeyboard.current = false;
  }, [collapsed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isShortcut(e, SHORTCUTS.togglePanel)) return;
      e.preventDefault();
      if (!e.repeat) toggle(true);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  const panel = useRef<HTMLDivElement>(null);
  /** Moves the panel from where it is now. */
  const mover = () => {
    const box = panel.current!.getBoundingClientRect();
    return (dx: number, dy: number) =>
      update({
        right: clamp(
          innerWidth - box.right - dx,
          0,
          Math.max(0, innerWidth - WIDTH),
        ),
        top: clamp(
          box.top + dy,
          0,
          Math.max(0, innerHeight - box.height - GAP),
        ),
      });
  };
  const startMove = (e: TargetedPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const move = mover();
    trackPointer(e, (ev) =>
      move(ev.clientX - e.clientX, ev.clientY - e.clientY),
    );
  };
  const moveByKey = (e: TargetedKeyboardEvent<HTMLElement>) => {
    const dir = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!dir) return;
    e.preventDefault();
    mover()(dir[0] * KEY_PX, dir[1] * KEY_PX);
  };

  // Clamped in CSS, so the panel moves in when the window shrinks and returns to its place when it grows.
  const place = {
    right: `max(0px, min(${right}px, 100vw - ${WIDTH}px))`,
    top: `${top}px`,
    // 100% is the panel's own height: it moves up only as far as it needs to fit.
    translate: `0 min(0px, 100vh - ${GAP}px - ${top}px - 100%)`,
  };

  // Collapsed, only the header stays, at the same width: the panel shrinks to it and hides the rest. No starting style: the panel of another card must show at once.
  return (
    <aside
      ref={panel}
      class={clsx(
        SURFACE,
        "panel z-10 shadow-xl shadow-shade/40",
        dragging && "editing",
        // Shrinks a little while held by its title. From the top right corner, which its place is measured from.
        "flex origin-top-right flex-col overflow-hidden has-[h2_button:active]:scale-98",
        instant.current
          ? "transition-none"
          : "[transition:scale_150ms_var(--ease-out),height_200ms_var(--ease-out)] motion-reduce:transition-none",
      )}
      style={{
        ...place,
        width: `${WIDTH}px`,
        // calc-size() lets the height move to and from the content's own; Chrome before 129 skips it and keeps maxHeight, without motion.
        height: collapsed
          ? `${HEADER + 2}px` // plus the top and bottom borders
          : `calc-size(auto, min(size, ${MAX_HEIGHT}))`,
        maxHeight: MAX_HEIGHT,
      }}
      aria-label={`Properties: ${title}`}
    >
      <header
        class="flex flex-none items-center px-3"
        style={{ height: `${HEADER}px` }}
      >
        <h2 class="m-0 flex-1 text-sm">
          <button
            type="button"
            class="h-7 w-full cursor-grab touch-none rounded-md border-0 bg-transparent p-0 text-left font-semibold select-none active:cursor-grabbing focus-ring outline-offset-2"
            title="Move panel: drag, or press the arrow keys"
            onPointerDown={startMove}
            onKeyDown={moveByKey}
          >
            {title}
          </button>
        </h2>
        <IconButton
          ref={toggleButton}
          icon={collapsed ? "expand" : "collapse"}
          label={`${collapsed ? "Expand" : "Collapse"} (${shortcutText(SHORTCUTS.togglePanel)})`}
          onClick={() => toggle()}
        />
      </header>
      <Separator />
      {/* Kept while collapsed: the fields keep their state and the scroll stays where it was. Inert, so Tab skips what doesn't show. */}
      <div
        class={clsx(
          // Relative: hidden file inputs scroll with their field; otherwise focusing one scrolls the whole panel, header and all, out of reach.
          "relative min-h-0 overflow-x-hidden overflow-y-auto slim-scrollbar",
          !instant.current &&
            "transition-opacity duration-200 ease-out motion-reduce:transition-none",
          collapsed && "opacity-0",
        )}
        inert={collapsed}
        onGotPointerCapture={() => {
          holdDrag();
          setDragging(true);
        }}
        onLostPointerCapture={() => setDragging(false)}
      >
        {/* Fixed width (panel minus its borders): the scrollbar covers the side padding instead of pushing the buttons out of line. */}
        <div style={{ width: `${WIDTH - 2}px` }}>{children}</div>
      </div>
    </aside>
  );
}
