import type {
  ComponentChildren,
  TargetedKeyboardEvent,
  TargetedPointerEvent,
} from "preact";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";

import { IconButton } from "@/components/ui/icon-button";
import { Separator } from "@/components/ui/separator";
import { SURFACE, Surface } from "@/components/ui/surface";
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

interface Props {
  title: string;
  /** Adds a button before the title that goes back to the panel before this one, like Esc does in the panel. */
  onBack?: () => void;
  /** Buttons before the collapse button. */
  action?: ComponentChildren;
  children: ComponentChildren;
}

/** Floating properties panel: moved by its title (drag or arrow keys), collapsible, remembers its place, always fully inside the window. */
export function Panel({ title, onBack, action, children }: Props) {
  // Measured from the right edge, so the collapse and reopen buttons are in the same spot.
  const [state, setState] = useUi("panel", {
    right: 16,
    top: 16,
    collapsed: false,
  });
  const { right, top, collapsed } = state;
  const update = (patch: Partial<typeof state>) =>
    setState({ ...state, ...patch });

  const collapseButton = useRef<HTMLButtonElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const byKeyboard = useRef(false);
  const toggle = () => {
    // Only from inside the panel: the shortcut leaves the focus on a card where it is.
    byKeyboard.current = !!document.activeElement?.matches(
      ".panel :focus-visible",
    );
    update(
      collapsed
        ? { collapsed: false }
        : // A tall panel may sit higher than `top`; keep the reopen button where this one is.
          {
            collapsed: true,
            top: panel.current!.getBoundingClientRect().top,
          },
    );
  };
  // What had the focus goes away: focus moves to the button in its place. Not after a mouse click, since keys pressed in the panel don't move the card.
  useLayoutEffect(() => {
    if (byKeyboard.current)
      (collapsed ? openButton : collapseButton).current!.focus();
    byKeyboard.current = false;
  }, [collapsed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isShortcut(e, SHORTCUTS.togglePanel)) return;
      e.preventDefault();
      if (!e.repeat) toggle();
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
  const shell = "panel z-10 shadow-xl shadow-shade/40";

  return (
    <>
      {/* Stays on the page while collapsed, or it has no time to fade out. No starting style: the panel of another card must show at once. */}
      <aside
        ref={panel}
        class={clsx(
          SURFACE,
          shell,
          "flex origin-top-right flex-col ease-out motion-reduce:transition-none",
          collapsed
            ? "pointer-events-none invisible scale-97 opacity-0 transition-[opacity,scale,visibility] duration-100"
            : // Visible at once, so it can take focus.
              // Shrinks a little while held by its title. From the top right corner, which its place is measured from.
              "transition-[opacity,scale] duration-150 has-[h2_button:active]:scale-98",
        )}
        style={{
          ...place,
          width: `${WIDTH}px`,
          maxHeight: MAX_HEIGHT,
        }}
        aria-label={`Properties: ${title}`}
        onKeyDown={(e) => {
          if (!onBack || !isShortcut(e, SHORTCUTS.back)) return;
          e.stopPropagation();
          onBack();
        }}
      >
        <header
          class={clsx(
            "flex flex-none items-center py-1 pr-3",
            onBack ? "pl-1.5" : "pl-3",
          )}
        >
          {onBack && (
            <IconButton icon="left" label="Back to the card" onClick={onBack} />
          )}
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
          {action}
          <IconButton
            ref={collapseButton}
            icon="collapse"
            label={`Collapse (${shortcutText(SHORTCUTS.togglePanel)})`}
            onClick={toggle}
          />
        </header>
        <Separator />
        <div
          class="min-h-0 overflow-x-hidden overflow-y-auto slim-scrollbar"
          onGotPointerCapture={holdDrag}
        >
          {/* Fixed width (panel minus its borders): the scrollbar covers the side padding instead of pushing the buttons out of line. */}
          <div style={{ width: `${WIDTH - 2}px` }}>{children}</div>
        </div>
      </aside>
      {collapsed && (
        // The margin puts this button exactly where the collapse button was.
        <Surface class={clsx(shell, "mr-2 p-1")} style={place}>
          <IconButton
            ref={openButton}
            icon="sliders"
            label={`Open properties panel (${shortcutText(SHORTCUTS.togglePanel)})`}
            onClick={toggle}
          />
        </Surface>
      )}
    </>
  );
}
