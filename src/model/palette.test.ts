import { describe, expect, it } from "vitest";

import { CARD_STYLE, DARK, DEFAULT_PALETTE, solid } from "./constants";
import { withPalette } from "./palette";

const palette = { ...DEFAULT_PALETTE, text: "#f0e0d0", card: "#302020" };

describe("withPalette", () => {
  it("fills in Auto colors from the page", () => {
    const style = withPalette(
      { ...CARD_STYLE, fills: [solid(""), solid(DARK, 20)] },
      palette,
    );
    expect(style.fills).toEqual([solid(palette.card), solid(DARK, 20)]);
    expect(style.text).toMatchObject({
      color: palette.text,
      secondary: "",
      accent: palette.accent,
    });
  });

  it("a see-through Card color goes into the fill's opacity", () => {
    const style = withPalette(
      { ...CARD_STYLE, fills: [solid("", 80)] },
      { ...palette, card: "#30202080" },
    );
    expect(style.fills).toEqual([solid("#302020", 40)]);
  });

  it("keeps the card's own colors", () => {
    const own = { color: DARK, secondary: "#556677", accent: "#e5243b" };
    const style = { ...CARD_STYLE, text: { ...CARD_STYLE.text, ...own } };
    expect(withPalette(style, palette).text).toMatchObject(own);
  });

  it("secondary text: the page's, unless the card sets its own text color", () => {
    const page = { ...palette, secondary: "#a0a4ae" };
    expect(withPalette(CARD_STYLE, page).text.secondary).toBe("#a0a4ae");
    const dark = { ...CARD_STYLE, text: { ...CARD_STYLE.text, color: DARK } };
    // "": the card's text color at 70%.
    expect(withPalette(dark, page).text.secondary).toBe("");
  });
});
