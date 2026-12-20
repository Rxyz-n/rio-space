import { describe, expect, it } from "vitest";

import { solid } from "@/model/constants";
import type { Fill } from "@/model/types";
import { fillsCss } from "./style";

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
