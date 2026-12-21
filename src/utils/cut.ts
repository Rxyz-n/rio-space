import { CORNERS } from "@/model/constants";
import type { BorderSide, Corner, Cut, Four } from "@/model/types";

type Point = [number, number];

const SIDES: Record<BorderSide, number> = {
  top: 0,
  right: 1,
  bottom: 2,
  left: 3,
};

const round = (n: number) => Math.round(n * 100) / 100;

/** The outline of a card `w` × `h` px with its cuts and rounded corners, as an SVG path running clockwise. */
export function cutPath(cuts: Cut[], radius: Four, w: number, h: number) {
  const most = Math.min(w, h) / 2;
  const lengths = [w, h, w, h];
  /** A point `t` px along side `i` (clockwise: top, right, bottom, left) and `d` px in from it. */
  const at = (i: number, t: number, d: number) => {
    const points: Point[] = [
      [t, d],
      [w - d, t],
      [w - t, h - d],
      [d, h - t],
    ];
    return points[i].map(round).join(" ");
  };
  // Corner i is where side i starts.
  const corners = (Object.keys(CORNERS) as Corner[]).map((name, i) => {
    const cut = cuts.findLast((c) => c.type === "corner" && c.corner === name);
    const size = cut?.type === "corner" ? cut.size : radius[i];
    return { size: Math.min(size, most), bevel: !!cut };
  });
  /** Dents on side i, as from-to px along it, clockwise. */
  const dents = (i: number) => {
    const L = lengths[i];
    // Positions are read from the left or the top, against the clockwise way on the bottom and left.
    const t = (percent: number) =>
      (L * (i < 2 ? percent : 100 - percent)) / 100;
    return cuts
      .flatMap((c) => {
        if (c.type === "corner" || SIDES[c.side] !== i) return [];
        const [a, b] =
          c.type === "notch"
            ? [t(c.at) - c.width / 2, t(c.at) + c.width / 2]
            : [t(c.from), t(c.to)];
        return [{ from: Math.min(a, b), to: Math.max(a, b), depth: c.depth }];
      })
      .sort((a, b) => a.from - b.from);
  };

  let d = `M${at(3, h - corners[0].size, 0)}`;
  corners.forEach(({ size, bevel }, i) => {
    if (size)
      d += bevel
        ? `L${at(i, size, 0)}`
        : `A${round(size)} ${round(size)} 0 0 1 ${at(i, size, 0)}`;
    for (const { from, to, depth } of dents(i)) {
      // The 45° ends meet in a point when the dent is narrower than twice its depth.
      const deep = Math.min(depth, (to - from) / 2);
      d += `L${at(i, from, 0)}L${at(i, from + deep, deep)}L${at(i, to - deep, deep)}L${at(i, to, 0)}`;
    }
    d += `L${at(i, lengths[i] - corners[(i + 1) % 4].size, 0)}`;
  });
  return `${d}Z`;
}
