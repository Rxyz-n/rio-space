import type { Point } from "@/model/types";
import { clipTo, pathPoints } from "./slant";

/** Which way an edge faces, from the way out of the card: 1 up or left, -1 down or right, 0 diagonally between. */
type Facing = 1 | 0 | -1;

interface Edge {
  from: Point;
  /** Along the edge, length 1. */
  dir: Point;
  /** Out of the card, length 1. */
  out: Point;
  /** Its length. */
  l: number;
}

/** How far a point is inside the line of an edge. */
const depth = ({ from, out }: Edge, [x, y]: Point) =>
  (from[0] - x) * out[0] + (from[1] - y) * out[1];

/** How far the outline turns from edge `a` to the next one, clockwise, in radians. Below 0 into a dent. */
const turn = ({ dir: a }: Edge, { dir: b }: Edge) =>
  Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);

/** A rim `size` px wide inside an outline from cutPath, which runs clockwise: a piece for each edge, with the way it faces. An edge has no piece deeper than where its neighbors meet, like the short ones of a rounded corner in a rim wider than its radius. Pieces reach `bleed` px outside the outline, so a blur doesn't fade the outer edge once they are cut to it. */
export function bevelPieces(path: string, size: number, bleed = 0) {
  const points = pathPoints(path);
  const edges = points
    .flatMap((p, i): Edge[] => {
      const q = points[(i + 1) % points.length];
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
      const l = Math.hypot(dx, dy);
      return l < 1e-6
        ? []
        : [{ from: p, dir: [dx / l, dy / l], out: [dy / l, -dx / l], l }];
    })
    // One that goes straight on is the same edge.
    .filter((e, i, all) => Math.abs(turn(all.at(i - 1)!, e)) > 1e-6);
  const span = (axis: 0 | 1) => {
    const all = points.map((p) => p[axis]);
    return Math.max(...all) - Math.min(...all);
  };
  const width = Math.min(size, span(0) / 2, span(1) / 2);
  return edges.flatMap((e, i) => {
    const [reach, end] = [width + bleed, e.l + width + bleed];
    const at = (along: number, k: number): Point => [
      e.from[0] + e.dir[0] * along - e.out[0] * k,
      e.from[1] + e.dir[1] * along - e.out[1] * k,
    ];
    let piece = [
      at(-reach, -bleed),
      at(end, -bleed),
      at(end, width),
      at(-reach, width),
    ];
    for (const step of [-1, 1]) {
      let turned = 0;
      let last = e;
      for (let n = 1; n < edges.length; n++) {
        const f = edges[(i + step * n + edges.length) % edges.length];
        const by = step > 0 ? turn(last, f) : turn(f, last);
        // Past a dent, or facing the same way again, an edge has no say in this one.
        if ((by < 0 && n > 1) || turned + by > Math.PI + 0.01) break;
        const sign = by < 0 ? -1 : 1;
        piece = clipTo(piece, (p) => sign * (depth(f, p) - depth(e, p)));
        if (by < 0) break;
        turned += by;
        last = f;
      }
    }
    if (piece.length < 3) return [];
    return {
      points: piece,
      // As drawn on the cut cards: an edge facing up and right is "between".
      facing: (Math.sign(Math.round(-(e.out[0] + e.out[1]))) || 0) as Facing,
    };
  });
}
