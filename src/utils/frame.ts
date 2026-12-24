import type { Border, Four } from "@/model/types";

/** Most of the image a corner can take, in %. The rest is stretched along the sides. */
const MAX_CORNER = 49;

const RECT = /<rect\b[^>]*?\/?>/g;

/** A number attribute of a tag; 0 when it isn't there, NaN when it isn't in the file's own unit. */
const num = (tag: string, name: string) =>
  Number(tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? 0);

/** How far a rectangle is from the edges of a w × h image, if it goes around all of it, evenly. null for any other. */
function ringInset(tag: string, w: number, h: number) {
  const x = num(tag, "x");
  const y = num(tag, "y");
  const even = (a: number, b: number) => Math.abs(a - b) < 0.01;
  return x >= 0 &&
    x < w / 4 &&
    y >= 0 &&
    y < h / 4 &&
    even(num(tag, "width"), w - 2 * x) &&
    even(num(tag, "height"), h - 2 * y)
    ? Math.min(x, y)
    : null;
}

/** The same tag as a path, whose corners can differ. It starts where a rectangle does, so dashes stay in place. */
function roundTag(tag: string, [tl, tr, br, bl]: Four) {
  const x = num(tag, "x");
  const y = num(tag, "y");
  const right = x + num(tag, "width");
  const bottom = y + num(tag, "height");
  const arc = (r: number, toX: number, toY: number) =>
    `A${r} ${r} 0 0 1 ${toX} ${toY}`;
  const d = [
    `M${x + tl} ${y}H${right - tr}${arc(tr, right, y + tr)}`,
    `V${bottom - br}${arc(br, right - br, bottom)}`,
    `H${x + bl}${arc(bl, x, bottom - bl)}V${y + tl}${arc(tl, x + tl, y)}Z`,
  ].join("");
  return tag
    .replace(/\s(x|y|width|height|rx|ry)="[^"]*"/g, "")
    .replace("<rect", `<path d="${d}"`);
}

/** The picture of a frame with its lines rounded like the card, and the border to draw it with. The lines are the rectangles around the whole image: the outermost gets the card's radius, those inside it stay parallel. null when it has none. `svg`: the text of the file, '' for other images. */
export function roundFrame(svg: string, border: Border, radius: Four) {
  const [w, h] = (svg.match(/viewBox="0 0 ([\d.]+ [\d.]+)"/)?.[1] ?? "")
    .split(" ")
    .map(Number);
  if (!w || !h) return null;
  const insets = (svg.match(RECT) ?? [])
    .map((tag) => ringInset(tag, w, h))
    .filter((n) => n !== null);
  if (!insets.length) return null;
  const outer = Math.min(...insets);
  const side = Math.min(w, h);
  /** Units of the image in one px of the card. */
  const scale = (side * border.corner) / 100 / border.width;
  // The curves have to end within the corners of the image. Larger corners at the same scale look the same, but a pattern that repeats would have less left to repeat.
  const needed = ((outer + Math.max(...radius) * scale) / side) * 100;
  const corner =
    border.edges === "repeat"
      ? border.corner
      : Math.max(border.corner, Math.min(MAX_CORNER, needed));
  const most = Math.max(0, (side * corner) / 100 - outer);
  return {
    svg: svg.replace(RECT, (tag) => {
      const inset = ringInset(tag, w, h);
      if (inset === null) return tag;
      return roundTag(
        tag,
        radius.map((r) =>
          Math.max(0, Math.min(r * scale, most) - (inset - outer)),
        ) as Four,
      );
    }),
    border: {
      ...border,
      corner,
      width: (border.width * corner) / border.corner,
    },
  };
}
