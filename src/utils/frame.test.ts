import { describe, expect, it } from "vitest";

import { DEFAULT_BORDER } from "@/model/constants";
import type { Four } from "@/model/types";
import { roundFrame } from "./frame";

const svg = (body: string) => `<svg viewBox="0 0 300 300">${body}</svg>`;
const ring = (inset: number, rest = "") =>
  `<rect x="${inset}" y="${inset}" width="${300 - 2 * inset}" height="${300 - 2 * inset}"${rest}/>`;
const all = (r: number): Four => [r, r, r, r];
/** Two units of the image in one px. */
const border = {
  ...DEFAULT_BORDER,
  look: "image" as const,
  corner: 30,
  width: 45,
};
/** The radius of every corner, by line. */
const radii = (text = "") =>
  [...text.matchAll(/ d="([^"]+)"/g)].map(([, d]) =>
    [...d.matchAll(/A([\d.]+)/g)].map((m) => Number(m[1])),
  );

describe("roundFrame", () => {
  it("gives the outermost line the card's radius, and keeps the others parallel", () => {
    const round = roundFrame(
      svg(ring(20, ' rx="9"') + ring(26)),
      border,
      all(20),
    );
    // From top right, clockwise.
    expect(radii(round?.svg)).toEqual([all(40), all(34)]);
    expect(round?.svg).not.toContain("rx=");
    expect(round?.border).toEqual(border);
  });

  it("rounds each corner on its own, down to square", () => {
    const round = roundFrame(svg(ring(20) + ring(26)), border, [0, 10, 20, 2]);
    expect(radii(round?.svg)).toEqual([
      [20, 40, 4, 0],
      [14, 34, 0, 0],
    ]);
  });

  it("takes larger corners of the image for a large radius, at the same scale", () => {
    const round = roundFrame(svg(ring(20)), border, all(50))!;
    expect(radii(round.svg)).toEqual([all(100)]);
    expect(round.border.corner).toBe(40);
    expect(round.border.width).toBe(60);
  });

  it("stops where the corners of the image end", () => {
    expect(radii(roundFrame(svg(ring(20)), border, all(500))?.svg)).toEqual([
      all(127),
    ]);
    const repeat = { ...border, edges: "repeat" as const };
    const round = roundFrame(svg(ring(20)), repeat, all(50))!;
    expect(radii(round.svg)).toEqual([all(70)]);
    expect(round.border).toEqual(repeat);
  });

  it("leaves everything else in the file as it is", () => {
    const other =
      '<rect x="200" y="14" width="86" height="86" rx="3"/><path d="M1 2"/>';
    expect(roundFrame(svg(ring(20) + other), border, all(5))?.svg).toContain(
      other,
    );
    expect(roundFrame(svg(other), border, all(5))).toBeNull();
    expect(roundFrame("", border, all(5))).toBeNull();
  });

  it("finds lines to round in every frame that comes with the app", () => {
    const files = import.meta.glob<string>("../assets/border-images/*.svg", {
      eager: true,
      query: "?raw",
      import: "default",
    });
    for (const [file, text] of Object.entries(files))
      expect(roundFrame(text, border, all(20)), file).not.toBeNull();
  });
});
