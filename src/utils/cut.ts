import { CORNERS } from "@/model/constants";
import type { BorderSide, Corner, Cut, Four, Point } from "@/model/types";
import { round, without } from "@/utils";

const SIDES: Record<BorderSide, number> = {
  top: 0,
  right: 1,
  bottom: 2,
  left: 3,
};

/** Rounding a cut's ends, where it turns 45°, by 1 px takes this much of the lines on both sides. */
const EIGHTH = Math.tan(Math.PI / 8);

/** The pieces of a card's outline, clockwise: corner i is where side i starts. The radius of a cut corner rounds the two ends of the cut. */
function outline(cuts: Cut[], radius: Four, w: number, h: number) {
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
  /** The room for corner i: up to the first dent on both sides of it, or the outline would cross itself. */
  const roomAt = (i: number) => {
    const before = (i + 3) % 4;
    const ends = dents(before).map(({ to }) => lengths[before] - to);
    const starts = dents(i).map(({ from }) => from);
    return Math.max(0, Math.min(most, ...ends, ...starts));
  };
  // Corner i is where side i starts.
  const corners = (Object.keys(CORNERS) as Corner[]).map((name, i) => {
    const cut = cuts.findLast((c) => c.type === "corner" && c.corner === name);
    const room = roomAt(i);
    if (cut?.type !== "corner")
      return { size: Math.min(radius[i], room), bevel: 0, r: 0 };
    const bevel = Math.min(cut.size, room);
    // How far the rounding of a cut's two ends reaches along the lines that meet there. At most until both meet in the middle of the cut: a plain rounded corner.
    const reach = Math.min(
      radius[i] * EIGHTH,
      bevel * Math.SQRT1_2,
      room - bevel,
    );
    return { size: bevel + reach, bevel, r: reach / EIGHTH };
  });

  return {
    corners,
    /** Where corner i begins, at the end of the side before it. */
    start: (i: number) => {
      const before = (i + 3) % 4;
      return at(before, lengths[before] - corners[i].size, 0);
    },
    /** Corner i, as path commands. */
    corner: (i: number) => {
      const { size, bevel, r } = corners[i];
      if (!size) return "";
      const arc = (r: number, end: string) =>
        `A${round(r)} ${round(r)} 0 0 1 ${end}`;
      if (!bevel) return arc(size, at(i, size, 0));
      if (!r) return `L${at(i, size, 0)}`;
      // Where the cut itself starts and ends, between its rounded ends.
      const k = (size - bevel) * Math.SQRT1_2;
      return `${arc(r, at(i, k, bevel - k))}L${at(i, bevel - k, k)}${arc(r, at(i, size, 0))}`;
    },
    /** Side i with its dents, up to where the next corner begins, as path commands. */
    side: (i: number) => {
      let d = "";
      for (const { from, to, depth } of dents(i)) {
        // The 45° ends meet in a point when the dent is narrower than twice its depth.
        const deep = Math.min(depth, (to - from) / 2);
        d += `L${at(i, from, 0)}L${at(i, from + deep, deep)}L${at(i, to - deep, deep)}L${at(i, to, 0)}`;
      }
      return `${d}L${at(i, lengths[i] - corners[(i + 1) % 4].size, 0)}`;
    },
    /** What is left of side i without its corners and dents, as from-to px along it. */
    straight: (i: number) =>
      without(
        [[corners[i].size, lengths[i] - corners[(i + 1) % 4].size]],
        dents(i).map(({ from, to }) => [from, to]),
      ),
  };
}

/** The outline of a card `w` × `h` px with its cuts and rounded corners, as an SVG path running clockwise. */
export function cutPath(cuts: Cut[], radius: Four, w: number, h: number) {
  const o = outline(cuts, radius, w, h);
  const pieces = [0, 1, 2, 3].map((i) => o.corner(i) + o.side(i));
  return `M${o.start(0)}${pieces.join("")}Z`;
}

/** The radius of the corners that are only rounded, as in that outline, for CSS to go with it. 0 for the cut ones. */
export const uncutRadius = (cuts: Cut[], radius: Four, w: number, h: number) =>
  outline(cuts, radius, w, h).corners.map(({ size, bevel }) =>
    bevel ? 0 : size,
  ) as Four;

/** One side of that outline with the corners at its two ends, as an open SVG path. */
export function sidePath(
  cuts: Cut[],
  radius: Four,
  w: number,
  h: number,
  side: BorderSide,
) {
  const o = outline(cuts, radius, w, h);
  const i = SIDES[side];
  return `M${o.start(i)}${o.corner(i)}${o.side(i)}${o.corner((i + 1) % 4)}`;
}

/** That outline moved in by `inset` px on each side, open along the top, where the card's label goes. top: from-to px of that opening, from the card's left. */
export function innerFrame(
  cuts: Cut[],
  radius: Four,
  w: number,
  h: number,
  [top, right, bottom, left]: Four,
) {
  const gaps = [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ];
  const names = Object.keys(CORNERS) as Corner[];
  const o = outline(
    cuts.flatMap<Cut>((c) => {
      if (c.type !== "corner") return c.side === "top" ? [] : [c];
      const [x, y] = gaps[names.indexOf(c.corner)];
      // As far from the card's cut as from the nearer side.
      const size = c.size + Math.min(x, y) * Math.SQRT2 - x - y;
      return [{ ...c, size: Math.max(0, size) }];
    }),
    radius.map((r, i) => Math.max(0, r - Math.min(...gaps[i]))) as Four,
    w - left - right,
    h - top - bottom,
  );
  const [from, to] = o.straight(SIDES.top)[0] ?? [0, 0];
  return {
    /** Drawn from the frame's own corner, `left` and `top` px into the card. */
    path: `M${o.start(1)}${[1, 2, 3].map((i) => o.corner(i) + o.side(i)).join("")}${o.corner(0)}`,
    top: [left + from, left + to],
  };
}

/** The straight pieces of its top edge, as from-to px from the left. */
export const topPieces = (cuts: Cut[], radius: Four, w: number, h: number) =>
  outline(cuts, radius, w, h).straight(SIDES.top);
