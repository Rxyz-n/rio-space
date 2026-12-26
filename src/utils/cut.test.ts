import { describe, expect, it } from "vitest";

import type { Four } from "@/model/types";
import { cutPath, innerFrame, sidePath, uncutRadius } from "./cut";

const square = [0, 0, 0, 0] as const;

describe("cutPath", () => {
  it("draws a plain box clockwise", () => {
    expect(cutPath([], [...square], 100, 60)).toBe(
      "M0 0L100 0L100 60L0 60L0 0Z",
    );
  });

  it("rounds corners that are not cut, and cuts those without a radius straight", () => {
    const path = cutPath(
      [{ type: "corner", corner: "topLeft", size: 10 }],
      [0, 8, 0, 0],
      100,
      60,
    );
    expect(path).toBe("M0 10L10 0L92 0A8 8 0 0 1 100 8L100 60L0 60L0 10Z");
  });

  it("rounds the ends of a cut, up to a plain rounded corner", () => {
    const path = (radius: number, w = 200) =>
      cutPath(
        [{ type: "corner", corner: "topLeft", size: 20 }],
        [radius, 0, 0, 0],
        w,
        w,
      );
    expect(path(10)).toBe(
      "M0 24.14A10 10 0 0 1 2.93 17.07L17.07 2.93A10 10 0 0 1 24.14 0L200 0L200 200L0 200L0 24.14Z",
    );
    const round = "A34.14 34.14 0 0 1 10 10L10 10A34.14 34.14 0 0 1 34.14 0";
    expect(path(500)).toContain(round);
    // No room left along the sides.
    expect(path(500, 40)).toContain("M0 20L20 0L40 0");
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

describe("uncutRadius", () => {
  it("stops the corners where a dent begins", () => {
    const cuts = [
      { type: "corner", corner: "topLeft", size: 45 },
      { type: "notch", side: "top", at: 50, width: 40, depth: 4 },
    ] as const;
    const radius: Four = [80, 80, 80, 80];
    expect(uncutRadius([...cuts], radius, 120, 200)).toEqual([0, 40, 60, 60]);
    expect(sidePath([...cuts], radius, 120, 200, "top")).toBe(
      "M0 40L40 0L40 0L44 4L76 4L80 0L80 0A40 40 0 0 1 120 40",
    );
  });

  it("leaves the cut corners to the outline, and keeps the others as in it", () => {
    const cuts = [{ type: "corner", corner: "topLeft", size: 20 } as const];
    expect(uncutRadius(cuts, [200, 200, 8, 0], 100, 60)).toEqual([0, 30, 8, 0]);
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

describe("innerFrame", () => {
  it("follows the card's rounded corners, open along the top", () => {
    expect(innerFrame([], [16, 16, 16, 16], 100, 80, [16, 8, 8, 8])).toEqual({
      path: "M76 0A8 8 0 0 1 84 8L84 48A8 8 0 0 1 76 56L8 56A8 8 0 0 1 0 48L0 8A8 8 0 0 1 8 0",
      top: [16, 84],
    });
  });

  it("stays as far from a cut corner as from the sides, and leaves out dents of the top", () => {
    const { path, top } = innerFrame(
      [
        { type: "corner", corner: "bottomRight", size: 24 },
        { type: "notch", side: "top", at: 50, width: 20, depth: 4 },
      ],
      [...square],
      100,
      80,
      [8, 8, 8, 8],
    );
    // 24 + 8√2 − 16.
    expect(path).toBe("M84 0L84 44.69L64.69 64L0 64L0 0");
    expect(top).toEqual([8, 92]);
  });
});
