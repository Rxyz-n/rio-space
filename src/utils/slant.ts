import { MARQUEE_FONT, MARQUEE_LINE } from "@/model/constants";
import type { BorderSide, MarqueeSlant, Point, Style } from "@/model/types";
import { round } from "@/utils";

const SIDES: BorderSide[] = ["top", "right", "bottom", "left"];

/** A closed path through `points`, without the same point twice in a row. */
function toPath(points: Point[]) {
  const texts = points.map((p) => p.map(round).join(" "));
  const kept = texts.filter((t, i) => t !== texts.at(i - 1));
  return `M${kept.join("L")}Z`;
}

/** How thick a marquee's band is across, px: a line of its words, and the padding above and below. */
export function bandThickness({ text, padding }: Style) {
  const line =
    MARQUEE_FONT * (text.size / 100) * MARQUEE_LINE * (text.lineHeight / 100);
  return line + padding[0] + padding[2];
}

/** How tall the ends of a band `across` px thick are, when it runs from one corner of a `w` × `h` card to the opposite one and its ends are cut straight up and down. `h` when the card is too low or too narrow to slant it. */
export function bandEnd(across: number, w: number, h: number) {
  // The ends are `t` tall and the band drops by h - t over w, so across = t * w / √(w² + (h - t)²). Solved for t: a t² + b t + c = 0.
  const a = w * w - across * across;
  if (a <= 0 || across >= h) return h;
  const b = 2 * across * across * h;
  const c = -across * across * (w * w + h * h);
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
}

/** A marquee's band, slanted across a `w` × `h` card. null when it lies flat, also when the card can't slant it. */
export function slantedBand(
  slant: MarqueeSlant,
  style: Style,
  w: number,
  h: number,
) {
  if (slant === "flat") return null;
  const across = bandThickness(style);
  const t = bandEnd(across, w, h);
  if (t >= h) return null;
  // Clockwise from the top left: its top and bottom are the long sides.
  const corners: Point[] =
    slant === "up"
      ? [
          [0, h - t],
          [w, 0],
          [w, t],
          [0, h],
        ]
      : [
          [0, 0],
          [w, h - t],
          [w, h],
          [0, t],
        ];
  return {
    across,
    /** How tall its ends are. */
    end: t,
    /** In degrees, clockwise. */
    angle: ((slant === "up" ? -1 : 1) * Math.atan2(h - t, w) * 180) / Math.PI,
    corners,
    /** One of its edges, as an open SVG path, like sidePath's. */
    side: (side: BorderSide) => {
      const i = SIDES.indexOf(side);
      const [a, b] = [corners[i], corners[(i + 1) % 4]];
      return `M${a.map(round).join(" ")}L${b.map(round).join(" ")}`;
    },
  };
}

/** The points of a path from cutPath, its rounded corners as short lines. */
export function pathPoints(path: string) {
  const points: Point[] = [];
  for (const [, command, args] of path.matchAll(/([MLAZ])([^MLAZ]*)/g)) {
    const n = args.trim().split(/\s+/).map(Number);
    if (command === "M" || command === "L") points.push([n[0], n[1]]);
    if (command !== "A") continue;
    // A small arc, clockwise: its center is on the right of the line from where it starts to where it ends.
    const [r, , , , , x, y] = n;
    const [px, py] = points.at(-1)!;
    const half = Math.hypot(x - px, y - py) / 2;
    if (!half) continue;
    const off = Math.sqrt(Math.max(r * r - half * half, 0)) / half;
    const cx = (px + x) / 2 - ((y - py) / 2) * off;
    const cy = (py + y) / 2 + ((x - px) / 2) * off;
    const from = Math.atan2(py - cy, px - cx);
    let to = Math.atan2(y - cy, x - cx);
    if (to < from) to += 2 * Math.PI;
    // A line every 4 px or so.
    const steps = Math.max(2, Math.ceil(((to - from) * r) / 4));
    for (let k = 1; k <= steps; k++) {
      const a = from + ((to - from) * k) / steps;
      points.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  }
  return points;
}

/** The part of a shape on one side of a straight line. `side`: how far a point is on that side, below 0 across the line. */
export function clipTo(points: Point[], side: (p: Point) => number) {
  const kept: Point[] = [];
  points.forEach((p, j) => {
    const q = points[(j + 1) % points.length];
    const [sp, sq] = [side(p), side(q)];
    if (sp >= 0) kept.push(p);
    if (sp >= 0 !== sq >= 0) {
      const k = sp / (sp - sq);
      kept.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
    }
  });
  return kept;
}

/** The part of a card's outline, a path from cutPath, inside its slanted band, as a path. The card's cuts and rounded corners then cut the band where they cut the card. */
export function clipToBand(path: string, band: Point[]) {
  // Sutherland–Hodgman: the band has no dents, so it can cut the outline one of its sides at a time.
  let points = pathPoints(path);
  band.forEach((a, i) => {
    const b = band[(i + 1) % 4];
    // Above 0 inside the band: its corners run clockwise.
    points = clipTo(
      points,
      ([x, y]) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]),
    );
  });
  // Nothing left: hides the card.
  return points.length < 3 ? "M0 0Z" : toPath(points);
}
