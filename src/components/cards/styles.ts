// Classes shared by several widgets.

/** Over the whole card, its padding included. */
export const WHOLE_CARD =
  "absolute inset-[calc(-1*var(--pt))_calc(-1*var(--pr))_calc(-1*var(--pb))_calc(-1*var(--pl))] overflow-clip";

/** Size of the main text in most widgets. */
export const TEXT =
  "text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))]";

/** The room of a list with nothing in it, around its Message. */
export const EMPTY_LIST =
  "grid min-h-0 flex-1 place-items-center overflow-hidden text-center [--ax:center]";

/** Cut short with "…" at the sides only, so that a trimmed line keeps its accents and tails. */
export const ONE_LINE = "overflow-x-clip text-ellipsis whitespace-nowrap";

/** Cuts a box to its letters: no room above the capitals and below the baseline. Chrome 133+; older versions keep the room. */
export const TRIM = "[text-box:trim-both_cap_alphabetic]";
/** Like TRIM, when the card's Vertical trim is on: see cardCss. For widgets whose text is in parts that don't know the card. */
export const TRIMMED = "[text-box:var(--trim)]";
/** Only above the first line, when another line follows. */
export const TRIM_START = "[text-box:trim-start_cap_alphabetic]";
/** Only below the last line. */
export const TRIM_END = "[text-box:trim-end_cap_alphabetic]";
/** For trimmed text in LED_FONT: its digits are 1em tall, more than the capitals that the box is cut to. */
export const LED_TRIM =
  "supports-[text-box:trim-both_cap_alphabetic]:pt-[calc(1em-1cap)]";

// Colors from the page's palette, as they are: see Board.
export const ALERT = "text-(--alert)";
export const WARNING = "text-(--warning)";
export const POSITIVE = "text-(--positive)";

/** For a popover of a widget: the page's palette instead of the app's own colors. */
export const PAGE_COLORS =
  "[--color-panel:var(--page-card)] [--color-ink:var(--page-text)] [--color-line:color-mix(in_srgb,var(--page-text)_var(--hover),var(--page-card))] [--color-field:color-mix(in_srgb,var(--page-text)_var(--soft),var(--page-card))] [--color-dim:var(--page-secondary)] [--color-accent:var(--page-accent)] [--color-on-accent:var(--page-text)] [--card-accent:var(--page-accent)] [--secondary:var(--page-secondary)]";

/** For what is beside the main text: see cardCss. */
export const SECONDARY = "text-(--secondary)";
