import { PaletteFields, ResetPalette } from "@/components/panel/palette-fields";
import { Popover } from "@/components/ui/popover";
import type { Palette } from "@/model/types";
import { holdDrag } from "@/store";

/** Shown on the button. */
const DOTS = ["text", "accent", "card"] as const;

interface Props {
  palette: Palette;
}

/** A button with the page's main colors that opens all of them, also while a card is selected. */
export const PageColors = ({ palette }: Props) => (
  <Popover
    label="Page colors"
    trigger={
      <span class="flex">
        {DOTS.map((key) => (
          <span
            key={key}
            class="-ml-[3px] size-3 rounded-full shadow-[0_0_0_1.5px_var(--color-panel)] first:ml-0"
            style={{ background: palette[key] }}
          />
        ))}
      </span>
    }
    triggerClass="inline-flex h-7 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-line bg-line/30 p-0 transition-colors hover:bg-line/50 active:bg-line motion-reduce:transition-none focus-ring outline-offset-1"
    // "panel": keys typed here belong to the fields, not to the selected cards.
    class="panel w-68 px-3 pt-1 pb-2.5"
  >
    {() => (
      // Laid out inside: a display class on the popover itself would keep it shown while closed.
      <div class="flex flex-col gap-2" onGotPointerCapture={holdDrag}>
        <div class="flex h-9 items-center justify-between">
          <h3 class="m-0 text-[13px] font-semibold">Page colors</h3>
          <ResetPalette palette={palette} />
        </div>
        <PaletteFields palette={palette} />
      </div>
    )}
  </Popover>
);
