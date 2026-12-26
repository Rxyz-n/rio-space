import type { ComponentChildren } from "preact";
import { useId, useLayoutEffect, useRef } from "preact/hooks";

import { clsx } from "@/utils";
import { IconButton } from "./icon-button";
import { SURFACE } from "./surface";

interface Props {
  open: boolean;
  title: string;
  /** Class for the width; wider for content in columns. */
  width?: string;
  /** Called when the dialog closes, however it was closed. Set `open` to false here. */
  onClose: () => void;
  children: ComponentChildren;
}

/** A box in the middle of the screen that blocks the page behind it. Keep rendering it while closed, or it has no time to fade out. The browser closes it on Esc or a click outside, keeps Tab inside, and puts focus back where it was. */
export function Dialog({
  open,
  title,
  width = "w-90",
  onClose,
  children,
}: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  // Keeps its title while fading out, even if what was picked changes it.
  const shownTitle = useRef(title);
  if (open) shownTitle.current = title;
  // Its content isn't drawn until it is needed, then kept, or it would be gone while it fades out.
  const opened = useRef(false);
  if (open) opened.current = true;
  useLayoutEffect(() => {
    if (open) dialog.current!.showModal();
    else dialog.current!.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      // Chrome before 134 ignores this: only Esc and the buttons close the dialog there.
      closedby="any"
      aria-labelledby={id}
      class={clsx(
        SURFACE,
        "max-h-[calc(100vh-32px)] max-w-[calc(100vw-32px)] overflow-y-auto p-4 text-start font-normal whitespace-normal shadow-xl shadow-shade/40 slim-scrollbar",
        width,
        // `display` and `overlay` keep it on screen, above the page, until it has faded out.
        "transition-[opacity,scale,display,overlay] transition-discrete duration-200 ease-out not-open:scale-96 not-open:opacity-0 not-open:duration-150 motion-reduce:transition-none starting:scale-96 starting:opacity-0",
        "backdrop:bg-shade/60 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200 backdrop:ease-out not-open:backdrop:opacity-0 not-open:backdrop:duration-150 motion-reduce:backdrop:transition-none starting:backdrop:opacity-0",
        // While fading out, clicks go to the page: a double click would add two widgets.
        "not-open:pointer-events-none",
      )}
      // Keys and presses in here must not reach the page: Delete would remove the selected card, holding would start editing.
      onKeyDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onClose={onClose}
    >
      <h2 id={id} class="m-0 mb-3 pr-8 text-[15px]/[1.4] font-semibold">
        {shownTitle.current}
      </h2>
      {opened.current && children}
      {/* Last, so the dialog opens with focus on its content. */}
      <div class="absolute top-3 right-3">
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>
    </dialog>
  );
}
