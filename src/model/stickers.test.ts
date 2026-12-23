import { expect, it } from "vitest";

import { DEFAULT_DATA } from "./constants";
import { recolor, STICKERS, stickerById, svgColors } from "./stickers";

it("every sticker has a name, a shape and colors of its own", () => {
  const broken = STICKERS.filter(
    (s) => !s.name || !(s.ratio > 0) || !svgColors(s.svg).length,
  );
  expect(broken).toEqual([]);
  expect(stickerById(DEFAULT_DATA.sticker.file)).toBeDefined();
  // Only "#rrggbb" can be changed: a color written another way would stay.
  for (const { svg } of STICKERS)
    expect(svg.match(/#[\da-f]{3,4}\b|#[\da-f]{8}\b|rgba?\(/gi)).toBeNull();
});

it("recolor: changes each place a color is used", () => {
  const ears = stickerById("cat-ears")!;
  expect(svgColors(ears.svg)).toEqual(["#fff7f9", "#e4b1c5", "#f7b5ca"]);
  const svg = decodeURIComponent(
    recolor(ears.svg, { "#f7b5ca": "#11223380" }).split(",")[1],
  );
  expect(svg).toContain('fill="#11223380"');
  expect(svg).not.toContain("#f7b5ca");
  expect(svg).toContain("#fff7f9");
});

it("a link to a part named like a color is not a color", () => {
  const svg = `<use href="#facade"/><rect fill="url(#beaded)"/><path fill="#abcdef"/>`;
  expect(svgColors(svg)).toEqual(["#abcdef"]);
  expect(decodeURIComponent(recolor(svg, { "#facade": "#112233" }))).toContain(
    'href="#facade"',
  );
});
