import { describe, expect, it } from "vitest";

import { cutPath, sidePath } from "./cut";

const square = [0, 0, 0, 0] as const;

describe("cutPath", () => {
  it("draws a plain box clockwise", () => {
    expect(cutPath([], [...square], 100, 60)).toBe(
      "M0 0L100 0L100 60L0 60L0 0Z",
    );
  });

  it("rounds corners that are not cut, and cuts the others straight", () => {
    const path = cutPath(
      [{ type: "corner", corner: "topLeft", size: 10 }],
      [8, 8, 0, 0],
      100,
      60,
    );
    expect(path).toBe("M0 10L10 0L92 0A8 8 0 0 1 100 8L100 60L0 60L0 10Z");
  });

  it("keeps a corner within half the shorter side", () => {
    expect(
      cutPath(
        [{ type: "corner", corner: "topRight", size: 500 }],
        [...square],
        100,
        60,
      ),
    ).toBe("M0 0L70 0L100 30L100 60L0 60L0 0Z");
  });

  it("places a notch from the left on the bottom, keeping its width", () => {
    const notch = {
      type: "notch",
      side: "bottom",
      at: 25,
      width: 20,
      depth: 5,
    } as const;
    expect(cutPath([notch], [...square], 100, 60)).toBe(
      "M0 0L100 0L100 60L35 60L30 55L20 55L15 60L0 60L0 0Z",
    );
    expect(cutPath([notch], [...square], 200, 60)).toContain(
      "L60 60L55 55L45 55L40 60",
    );
  });

  it("stretches a recess with the card, its ends meeting when it is narrow", () => {
    const recess = {
      type: "recess",
      side: "left",
      from: 40,
      to: 60,
      depth: 30,
    } as const;
    expect(cutPath([recess], [...square], 100, 50)).toBe(
      "M0 0L100 0L100 50L0 50L0 30L5 25L5 25L0 20L0 0Z",
    );
  });
});

describe("sidePath", () => {
  it("draws one side with its dents and the corners at both ends", () => {
    const path = sidePath(
      [
        { type: "corner", corner: "topLeft", size: 10 },
        { type: "notch", side: "top", at: 50, width: 20, depth: 4 },
      ],
      [0, 8, 0, 0],
      100,
      60,
      "top",
    );
    expect(path).toBe("M0 10L10 0L40 0L44 4L56 4L60 0L92 0A8 8 0 0 1 100 8");
  });

  it("starts the left side at the bottom", () => {
    expect(sidePath([], [...square], 100, 60, "left")).toBe("M0 60L0 0");
  });
});
