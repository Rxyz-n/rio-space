import { describe, expect, it } from "vitest";

import {
  colorAndOpacity,
  FORMATS,
  joinAlpha,
  readHex,
  splitAlpha,
  typedColor,
  withAlpha,
} from "./color";

describe("alpha", () => {
  it("splits a color without alpha at 100%", () =>
    expect(splitAlpha("#24262d")).toEqual({ hex: "#24262d", alpha: 100 }));

  it("splits the alpha digits", () => {
    expect(splitAlpha("#24262d80").hex).toBe("#24262d");
    expect(splitAlpha("#24262d80").alpha).toBeCloseTo(50.2, 1);
  });

  it("joins without alpha digits at 100%", () => {
    expect(joinAlpha("#24262d", 100)).toBe("#24262d");
    expect(joinAlpha("#24262d", 99.9)).toBe("#24262d");
    expect(joinAlpha("#24262d", 0)).toBe("#24262d00");
  });

  it("goes back to the same digits", () => {
    for (let a = 0; a < 255; a++) {
      const c = `#123456${a.toString(16).padStart(2, "0")}`;
      expect(joinAlpha("#123456", splitAlpha(c).alpha)).toBe(c);
    }
  });

  it("goes back to the same whole %", () => {
    for (let n = 0; n <= 100; n++)
      expect(Math.round(splitAlpha(joinAlpha("#123456", n)).alpha)).toBe(n);
  });

  it("withAlpha multiplies the color's own opacity", () => {
    expect(withAlpha("#eceef2", 70)).toBe("#eceef2b3");
    expect(withAlpha("#eceef280", 50)).toBe("#eceef240");
    expect(withAlpha("#eceef2", 100)).toBe("#eceef2");
  });

  it("colorAndOpacity rounds to the whole %", () =>
    expect(colorAndOpacity("#11121566")).toEqual({
      color: "#111215",
      opacity: 40,
    }));
});

describe("formats", () => {
  it.each([
    ["#ff0000", "rgb", [255, 0, 0]],
    ["#ff0000", "hsl", [0, 100, 50]],
    ["#ff0000", "hsb", [0, 100, 100]],
    ["#4c9dff", "rgb", [76, 157, 255]],
    ["#4c9dff", "hsl", [213, 100, 65]],
    ["#4c9dff", "hsb", [213, 70, 100]],
    ["#808080", "hsl", [0, 0, 50]],
    ["#808080", "hsb", [0, 0, 50]],
    ["#000000", "hsl", [0, 0, 0]],
    ["#ffffff", "hsl", [0, 0, 100]],
  ] as const)("%s in %s", (hex, format, numbers) =>
    expect(FORMATS[format].from(hex).map(Math.round)).toEqual(numbers),
  );

  it.each(["#ff0000", "#4c9dff", "#24262d", "#eceef2", "#3ccb6f", "#000000"])(
    "%s comes back from each format",
    (hex) => {
      for (const f of Object.values(FORMATS))
        expect(f.to(f.from(hex))).toBe(hex);
    },
  );

  it("an HSL with hue 360 is red", () =>
    expect(FORMATS.hsl.to([360, 100, 50])).toBe("#ff0000"));
});

it("typedColor: its own opacity goes first", () => {
  expect(typedColor("#4c9dff", 70)).toBe("#4c9dffb3");
  expect(typedColor("#4c9dff80", 70)).toBe("#4c9dff80");
  expect(typedColor("#4c9dffff", 70)).toBe("#4c9dff");
});

it("readHex: with or without #, short or long", () => {
  expect(["#4c9dff", "4C9DFF", " #4cf ", "4cf"].map(readHex)).toEqual([
    "4C9DFF",
    "4C9DFF",
    "44CCFF",
    "44CCFF",
  ]);
  expect(["#4c9dff80", "4c9dff80"].map(readHex)).toEqual([
    "4C9DFF80",
    "4C9DFF80",
  ]);
  expect(["", "4c9df", "#4c9dff8", "red"].map(readHex)).toEqual([
    null,
    null,
    null,
    null,
  ]);
});
