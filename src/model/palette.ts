import { splitAlpha } from "@/utils/color";
import type { Palette, Style } from "./types";

/**
 * A look with its Auto colors taken from the page's palette: what a card shows, and what a component keeps when it is made.
 * The secondary text color stays "" where it is the text color at 70%: when the card sets its own text color, or the palette has no secondary text color of its own.
 */
export function withPalette(style: Style, palette: Palette): Style {
  const { color, secondary, accent } = style.text;
  // A fill keeps its color's opacity apart: a see-through Card color goes into it.
  const card = splitAlpha(palette.card);
  return {
    ...style,
    fills: style.fills.map((f) =>
      f.type === "color" && !f.color
        ? {
            ...f,
            color: card.hex,
            opacity: Math.round((f.opacity * card.alpha) / 100),
          }
        : f,
    ),
    text: {
      ...style.text,
      color: color || palette.text,
      secondary: secondary || (color ? "" : palette.secondary),
      accent: accent || palette.accent,
    },
  };
}
