import { describe, expect, it } from "vitest";

import { DEFAULT_STYLE } from "@/model/constants";
import { cutPath } from "./cut";
import { bandEnd, bandThickness, clipToBand, slantedBand } from "./slant";

// 20px words at a line height of 1.2, and 12px above and below.
const style = DEFAULT_STYLE;

describe("bandThickness", () => {
  it("is a line of words and the padding above and below", () => {
    expect(bandThickness(style)).toBe(48);
  });

  it("grows with the text size", () => {
    const big = { ...style, text: { ...style.text, size: 200 } };
    expect(bandThickness(big)).toBe(72);
  });
});

describe("bandEnd", () => {
  it("keeps the band as thick as asked across", () => {
    const [across, w, h] = [40, 600, 300];
    const t = bandEnd(across, w, h);
    expect((t * w) / Math.hypot(w, h - t)).toBeCloseTo(across);
  });

  it("is the card's height when the card is too low or too narrow", () => {
    expect(bandEnd(48, 600, 40)).toBe(40);
    expect(bandEnd(48, 30, 300)).toBe(300);
  });
});

describe("slantedBand", () => {
  it("lies flat when asked, or when the card is too low", () => {
    expect(slantedBand("flat", style, 600, 300)).toBeNull();
    expect(slantedBand("up", style, 600, 48)).toBeNull();
  });

  it("runs up from the bottom left corner to the top right one", () => {
    const band = slantedBand("up", style, 600, 300)!;
    const t = band.end;
    expect(band.corners).toEqual([
      [0, 300 - t],
      [600, 0],
      [600, t],
      [0, 300],
    ]);
    expect(band.angle).toBeLessThan(0);
    expect(band.side("left")).toBe(
      `M0 300L0 ${Math.round((300 - t) * 100) / 100}`,
    );
  });

  it("runs down from the top left corner to the bottom right one, at the same angle the other way", () => {
    const down = slantedBand("down", style, 600, 300)!;
    const up = slantedBand("up", style, 600, 300)!;
    expect(down.corners[0]).toEqual([0, 0]);
    expect(down.corners[2]).toEqual([600, 300]);
    expect(down.angle).toBeCloseTo(-up.angle);
  });

  it("is steeper on a taller card", () => {
    const low = slantedBand("up", style, 600, 150)!;
    const tall = slantedBand("up", style, 600, 300)!;
    expect(tall.angle).toBeLessThan(low.angle);
  });
});

describe("clipToBand", () => {
  // Up from 0 100 to 100 0, ending 20 px tall.
  const band: [number, number][] = [
    [0, 80],
    [100, 0],
    [100, 20],
    [0, 100],
  ];
  const square = [0, 0, 0, 0] as [number, number, number, number];

  it("keeps the whole band on a card without cuts", () => {
    expect(clipToBand(cutPath([], square, 100, 100), band)).toBe(
      "M100 0L100 20L0 100L0 80Z",
    );
  });

  it("cuts the band where a cut corner of the card would be", () => {
    const path = cutPath(
      [{ type: "corner", corner: "topRight", size: 40 }],
      square,
      100,
      100,
    );
    // The corner cut runs from 60 0 to 100 40, across the band's end.
    expect(clipToBand(path, band)).toBe("M77.78 17.78L88.89 28.89L0 100L0 80Z");
  });

  it("follows a rounded corner of the card", () => {
    const path = cutPath([], [0, 0, 0, 40], 100, 100);
    const points = clipToBand(path, band).match(/[\d.]+ [\d.]+/g)!;
    // Points along the arc, 40 px from the corner it rounds.
    const onArc = points
      .map((p) => p.split(" ").map(Number))
      .filter(([x, y]) => x < 40 && y > 60);
    expect(onArc.length).toBeGreaterThan(3);
    for (const [x, y] of onArc.slice(1, -1))
      expect(Math.hypot(x - 40, y - 60)).toBeCloseTo(40, 0);
  });

  it("hides a band cut away entirely", () => {
    const outside: [number, number][] = [
      [200, 0],
      [300, 0],
      [300, 20],
      [200, 20],
    ];
    expect(clipToBand(cutPath([], square, 100, 100), outside)).toBe("M0 0Z");
  });
});
