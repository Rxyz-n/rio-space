// Classes shared by several widgets.

/** Over the whole card, its padding included. */
export const WHOLE_CARD =
  "absolute inset-[calc(-1*var(--pt))_calc(-1*var(--pr))_calc(-1*var(--pb))_calc(-1*var(--pl))] overflow-clip";

/** Cut short with "…" at the sides only, so that a trimmed line keeps its accents and tails. */
export const ONE_LINE = "overflow-x-clip text-ellipsis whitespace-nowrap";

/** Cuts a box to its letters: no room above the capitals and below the baseline. Chrome 133+; older versions keep the room. */
export const TRIM = "[text-box:trim-both_cap_alphabetic]";
/** Only above the first line, when another line follows. */
export const TRIM_START = "[text-box:trim-start_cap_alphabetic]";
/** Only below the last line. */
export const TRIM_END = "[text-box:trim-end_cap_alphabetic]";
/** For trimmed text in LED_FONT: its digits are 1em tall, more than the capitals that the box is cut to. */
export const LED_TRIM =
  "supports-[text-box:trim-both_cap_alphabetic]:pt-[calc(1em-1cap)]";

// Colors mixed with the card's text color, to stay readable on light and dark cards.
export const RED =
  "text-[color-mix(in_oklab,#ff5a52_var(--tint),currentcolor)]";
export const ORANGE =
  "text-[color-mix(in_oklab,#ff9f2e_var(--tint),currentcolor)]";
export const GREEN =
  "text-[color-mix(in_oklab,#34c759_var(--tint),currentcolor)]";
export const YELLOW =
  "text-[color-mix(in_oklab,#e3bf3c_var(--tint),currentcolor)]";

// The card's accent color; until one is chosen, blue or yellow mixed the same way.
export const ACCENT_OR_BLUE =
  "text-[color:var(--card-accent,color-mix(in_oklab,var(--color-accent)_var(--tint),currentcolor))]";
export const ACCENT_OR_YELLOW =
  "text-[color:var(--card-accent,color-mix(in_oklab,#e3bf3c_var(--tint),currentcolor))]";
