// Classes shared by several widgets.

/** Over the whole card, its padding included. */
export const WHOLE_CARD =
  "absolute inset-[calc(-1*var(--pt))_calc(-1*var(--pr))_calc(-1*var(--pb))_calc(-1*var(--pl))] overflow-clip";

// Colors mixed with the card's text color, to stay readable on light and dark cards.
export const RED =
  "text-[color-mix(in_oklab,#ff5a52_var(--tint),currentcolor)]";
export const ORANGE =
  "text-[color-mix(in_oklab,#ff9f2e_var(--tint),currentcolor)]";
export const YELLOW =
  "text-[color-mix(in_oklab,#e3bf3c_var(--tint),currentcolor)]";

// The card's accent color; until one is chosen, blue or yellow mixed the same way.
export const ACCENT_OR_BLUE =
  "text-[color:var(--card-accent,color-mix(in_oklab,var(--color-accent)_var(--tint),currentcolor))]";
export const ACCENT_OR_YELLOW =
  "text-[color:var(--card-accent,color-mix(in_oklab,#e3bf3c_var(--tint),currentcolor))]";
