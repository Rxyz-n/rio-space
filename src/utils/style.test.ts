import { describe, expect, it } from "vitest";

import { DEFAULT_STYLE, solid } from "@/model/constants";
import type { Fill } from "@/model/types";
import { fillsCss, frameCss, tintCss } from "./style";

const base = { opacity: 100, visible: true };
const image: Fill = {
  ...base,
  type: "image",
  image: "photo",
  fit: "fill",
  x: 50,
  y: 50,
  blur: 0,
};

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
      "linear-gradient(90deg, #aabbcc33 0%, #ddeeff66 100%), linear-gradient(#112233ff 0 0)",
    );
  });
  it("is empty when an image shows, or nothing does", () => {
    expect(fillsCss([solid("#112233"), image])).toBe("");
    expect(fillsCss([{ ...solid("#112233"), visible: false }])).toBe("");
    expect(fillsCss([])).toBe("");
  });
  it("skips hidden images and those not chosen yet", () => {
    const css = "linear-gradient(#112233ff 0 0)";
    expect(fillsCss([solid("#112233"), { ...image, visible: false }])).toBe(
      css,
    );
    expect(fillsCss([solid("#112233"), { ...image, image: "" }])).toBe(css);
  });
});

describe("frameCss", () => {
  const style = {
    ...DEFAULT_STYLE,
    border: { ...DEFAULT_STYLE.border, look: "image" as const, width: 48 },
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
