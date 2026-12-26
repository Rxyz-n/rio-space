import { describe, expect, it } from "vitest";

import {
  DARK,
  DEFAULT_BEVEL,
  DEFAULT_BORDER,
  DEFAULT_SHADOW,
  DEFAULT_STYLE,
  NO_LABEL,
  solid,
} from "@/model/constants";
import type { Border, Fill, Style } from "@/model/types";
import {
  borderRoom,
  cardCss,
  fillCss,
  fillsCss,
  frameCss,
  insideBorder,
  labelRoom,
  patternCss,
  tintCss,
} from "./style";

const base = { opacity: 100, visible: true };
const image: Fill = {
  ...base,
  type: "image",
  image: "photo",
  fit: "fill",
  x: 50,
  y: 50,
  blur: 0,
  scale: 100,
  contrast: 100,
};

describe("labelRoom", () => {
  it("grows with the text, and is nothing without words", () => {
    const text = { ...DEFAULT_STYLE.text, size: 150 };
    const style = { ...DEFAULT_STYLE, text };
    expect(labelRoom({ style, label: { ...NO_LABEL, title: "A" } })).toBe(48);
    expect(labelRoom({ style, label: { ...NO_LABEL, tag: "A" } })).toBe(48);
    expect(labelRoom({ style, label: NO_LABEL })).toBe(0);
  });
});

describe("fillsCss", () => {
  it("puts the top fill first, with its opacity in its colors", () => {
    const gradient: Fill = {
      type: "gradient",
      shape: "linear",
      angle: 90,
      stops: [
        { color: "#aabbcc", opacity: 50, at: 0 },
        { color: "#ddeeff", opacity: 100, at: 100 },
      ],
      opacity: 40,
      visible: true,
    };
    expect(fillsCss([solid("#112233"), gradient])).toBe(
      "linear-gradient(90deg, #aabbcc33 0%, #ddeeff66 100%), linear-gradient(#112233 0 0)",
    );
  });
  it("is empty when an image shows, or nothing does", () => {
    expect(fillsCss([solid("#112233"), image])).toBe("");
    expect(fillsCss([{ ...solid("#112233"), visible: false }])).toBe("");
    expect(fillsCss([])).toBe("");
  });
  it("skips hidden images and those not chosen yet", () => {
    const css = "linear-gradient(#112233 0 0)";
    expect(fillsCss([solid("#112233"), { ...image, visible: false }])).toBe(
      css,
    );
    expect(fillsCss([solid("#112233"), { ...image, image: "" }])).toBe(css);
  });
});

describe("fillCss: image", () => {
  it("is as before at 100% scale and contrast", () => {
    expect(fillCss({ ...image, blur: 4 }, "a.png")).toEqual({
      background: 'url("a.png") 50% 50% / cover no-repeat',
      inset: "-8px",
      filter: "blur(4px)",
      opacity: 1,
    });
  });

  it("grows from its position, keeping the blur and covering the card", () => {
    const css = fillCss(
      { ...image, x: 20, y: 30, scale: 200, blur: 4 },
      "a.png",
    );
    expect(css).toMatchObject({
      transform: "scale(2)",
      transformOrigin: "20% 30%",
      filter: "blur(2px)",
    });
    // "fill" smaller than the card would leave it uncovered.
    expect(fillCss({ ...image, scale: 50 }, "a.png").transform).toBeUndefined();
    expect(
      fillCss({ ...image, fit: "fit", scale: 50 }, "a.png").transform,
    ).toBe("scale(0.5)");
  });

  it("resizes tiles by drawing the layer smaller, then scaling it from its corner", () => {
    expect(
      fillCss({ ...image, fit: "tile", scale: 50, blur: 2 }, "a.png"),
    ).toMatchObject({
      background: 'url("a.png") 8px 8px / auto repeat',
      inset: "-4px auto auto -4px",
      width: "calc((100% + 8px) / 0.5)",
      height: "calc((100% + 8px) / 0.5)",
      transform: "scale(0.5)",
      transformOrigin: "0 0",
      filter: "blur(4px)",
    });
  });

  it("adds contrast to the filter", () => {
    expect(fillCss({ ...image, contrast: 60 }, "a.png").filter).toBe(
      "contrast(60%)",
    );
    expect(fillCss({ ...image, blur: 3, contrast: 150 }, "a.png").filter).toBe(
      "blur(3px) contrast(150%)",
    );
  });
});

describe("patternCss", () => {
  const dots: Fill & { type: "pattern" } = {
    ...base,
    type: "pattern",
    pattern: "dots",
    color: "#112233",
    scale: 100,
  };

  it("draws in the pattern's color, at the given strength", () => {
    expect(patternCss({ ...dots, pattern: "lines" }, 0.4)).toBe(
      "repeating-linear-gradient(135deg, #11223366 0 1px, transparent 1px 4px)",
    );
  });

  it("scales the drawing", () => {
    expect(patternCss({ ...dots, scale: 200 })).toBe(
      "radial-gradient(circle, #112233 0 2.2px, transparent 3.2px) 0 0 / 10px 10px, radial-gradient(circle, #112233 0 2.2px, transparent 3.2px) 5px 5px / 10px 10px",
    );
    expect(patternCss({ ...dots, pattern: "grain", scale: 50 })).toMatch(
      /^url\("data:image\/svg\+xml,.+"\) 0 0 \/ 120px 120px$/,
    );
  });

  it("draws the lines of the grid thicker only when it is large", () => {
    expect(patternCss({ ...dots, pattern: "grid", scale: 200 })).toBe(
      "linear-gradient(#112233 0 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, #112233 0 1px, transparent 1px) 0 0 / 24px 24px",
    );
    expect(patternCss({ ...dots, pattern: "grid", scale: 400 })).toContain(
      "#112233 0 2px, transparent 2px) 0 0 / 48px 48px",
    );
  });

  it("draws those of a comic once, over the whole card, the same every time", () => {
    for (const pattern of ["halftone", "speed"] as const) {
      const css = patternCss({ ...dots, pattern });
      expect(css).toMatch(
        /^url\("data:image\/svg\+xml,.+"\) 0 0 \/ 100% 100%$/,
      );
      expect(css).toContain(encodeURIComponent("#112233"));
      expect(css).not.toContain("NaN");
      expect(patternCss({ ...dots, pattern })).toBe(css);
      expect(patternCss({ ...dots, pattern, scale: 300 })).not.toBe(css);
    }
  });

  it("goes into the background a tab shows before the page loads", () => {
    expect(
      fillsCss([solid("#445566"), { ...dots, pattern: "scan", opacity: 20 }]),
    ).toBe(
      "repeating-linear-gradient(#11223333 0 1px, transparent 1px 3px), linear-gradient(#445566 0 0)",
    );
  });
});

describe("frameCss", () => {
  const style = {
    border: { ...DEFAULT_BORDER, look: "image" as const, width: 48 },
    radius: DEFAULT_STYLE.radius,
    opacity: 100,
  };

  it("sizes the picture, not a border, so a small card scales it down", () => {
    expect(frameCss(style, "frame.svg")).toEqual({
      opacity: 1,
      borderRadius: "0px 0px 0px 0px",
      borderImage: 'url("frame.svg") 30% 30% / 48px stretch',
    });
  });

  it("shows a border of one color until a picture is chosen", () => {
    expect(frameCss(style, "")).toMatchObject({
      border: `48px solid ${style.border.color}`,
    });
  });

  it("tints the picture, cut to its shape, only once a tint is chosen", () => {
    expect(tintCss(style, "frame.svg")).toBeNull();
    const tinted = { ...style, border: { ...style.border, tint: "#e58aa8" } };
    expect(tintCss(tinted, "")).toBeNull();
    expect(tintCss(tinted, "frame.svg")).toEqual({
      opacity: 1,
      background: "#e58aa8",
      mixBlendMode: "color",
      WebkitMaskBoxImage: 'url("frame.svg") 30% 30% / 48px stretch',
    });
  });
});

describe("borderRoom", () => {
  const border = (patch: Partial<Border>) => ({ ...DEFAULT_BORDER, ...patch });

  it("takes the width on every side, or only on the border's side", () => {
    expect(borderRoom([])).toEqual([0, 0, 0, 0]);
    expect(borderRoom([border({ look: "rgb", width: 6 })])).toEqual([
      6, 6, 6, 6,
    ]);
    expect(borderRoom([border({ width: 4, side: "right" })])).toEqual([
      0, 4, 0, 0,
    ]);
  });

  it("takes only the inset of a picture's width, whatever its side", () => {
    expect(
      borderRoom([
        border({ look: "image", width: 40, inset: 25, side: "top" }),
      ]),
    ).toEqual([10, 10, 10, 10]);
  });

  it("takes the widest border on each side, as they overlap", () => {
    expect(
      borderRoom([
        border({ width: 2 }),
        border({ look: "rgb", width: 8, side: "bottom" }),
        border({ width: 5, side: "left" }),
        border({ width: 3, side: "bottom" }),
      ]),
    ).toEqual([2, 2, 8, 5]);
  });

  it("leaves out hidden borders", () => {
    expect(
      borderRoom([border({ width: 2 }), border({ width: 8, visible: false })]),
    ).toEqual([2, 2, 2, 2]);
  });

  it("leaves the room inside", () => {
    expect(
      insideBorder({ W: 800, H: 600 }, [border({ width: 5, side: "top" })]),
    ).toEqual({ W: 800, H: 595 });
  });
});

describe("cardCss", () => {
  const drop = (y: number, opacity: number) => ({
    ...DEFAULT_SHADOW,
    y,
    opacity,
  });

  it("casts the drop shadows, the top one first, and leaves the rest to their own layers", () => {
    const style: Style = {
      ...DEFAULT_STYLE,
      shadows: [drop(2, 40), DEFAULT_BEVEL, drop(8, 100)],
    };
    expect(cardCss(style).boxShadow).toBe(
      `0px 8px 24px ${DARK}, 0px 2px 24px ${DARK}66`,
    );
    expect(cardCss({ ...style, shadows: [DEFAULT_BEVEL] }).boxShadow).toBe(
      "none",
    );
    const hidden = { ...drop(8, 100), visible: false };
    expect(cardCss({ ...style, shadows: [hidden] }).boxShadow).toBe("none");
  });

  it("leaves the drop shadows of a cut card to its outline", () => {
    const cut = cardCss({
      ...DEFAULT_STYLE,
      shadows: [drop(8, 40)],
      cuts: [{ type: "corner", corner: "topLeft", size: 24 }],
    });
    expect(cut.boxShadow).toBe("none");
  });
});
