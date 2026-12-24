import type { Point } from "@/model/types";
import { pathPoints } from "./slant";

/** Which way an edge faces, from the way out of the card: 1 up or left, -1 down or right, 0 diagonally between. */
type Facing = 1 | 0 | -1;

interface Edge {
  from: Point;
  /** Along the edge, length 1. */
  dir: Point;
  /** Out of the card, length 1. */
  out: Point;
}

/** Where the lines `k` px inside edges `a` and `b`, which meet at a corner, cross. Negative `k` is outside. */
function corner(a: Edge, b: Edge, k: number): Point {
  const pa: Point = [a.from[0] - a.out[0] * k, a.from[1] - a.out[1] * k];
  const pb: Point = [b.from[0] - b.out[0] * k, b.from[1] - b.out[1] * k];
  const cross = a.dir[0] * b.dir[1] - a.dir[1] * b.dir[0];
  if (Math.abs(cross) < 1e-9) return pb;
  const t = ((pb[0] - pa[0]) * b.dir[1] - (pb[1] - pa[1]) * b.dir[0]) / cross;
  return [pa[0] + t * a.dir[0], pa[1] + t * a.dir[1]];
}

/** A rim `size` px wide inside an outline from cutPath, which runs clockwise: one four-sided piece per edge, with the way it faces. Pieces reach `bleed` px outside the outline, so a blur doesn't fade the outer edge once they are cut to it. */
export function bevelPieces(path: string, size: number, bleed = 0) {
  const points = pathPoints(path);
  const edges = points.flatMap((p, i): Edge[] => {
    const q = points[(i + 1) % points.length];
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const l = Math.hypot(dx, dy);
    return l < 1e-6
      ? []
      : [{ from: p, dir: [dx / l, dy / l], out: [dy / l, -dx / l] }];
  });
  return edges.map((e, i) => {
    const prev = edges[(i + edges.length - 1) % edges.length];
    const next = edges[(i + 1) % edges.length];
    return {
      points: [
        corner(prev, e, -bleed),
        corner(e, next, -bleed),
        corner(e, next, size),
        corner(prev, e, size),
      ],
      // As drawn on the cut cards: an edge facing up and right is "between".
      facing: (Math.sign(Math.round(-(e.out[0] + e.out[1]))) || 0) as Facing,
    };
  });
}
