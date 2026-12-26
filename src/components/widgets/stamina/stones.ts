import type { StoneShape } from "@/model/types";
import { round } from "@/utils";

// Cut stones, each drawn as facets in a box of 100 x 130.

type Point = [x: number, y: number];
/** How dark the facet is, from 0 to 4, and its corners. */
type Facet = [shade: number, ...corners: Point[]];

const ring = (
  n: number,
  rx: number,
  ry: number,
  cx: number,
  cy: number,
  turn = 0,
) =>
  Array.from({ length: n }, (_, i): Point => {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2 + turn;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

/** The facets between two outlines with as many corners. */
const between = (outer: Point[], inner: Point[], shades: number[]) =>
  outer.map((p, i): Facet => {
    const j = (i + 1) % outer.length;
    return [shades[i], p, outer[j], inner[j], inner[i]];
  });

const starOut: Point[] = [
  [50, 2],
  [68, 46],
  [99, 65],
  [68, 84],
  [50, 128],
  [32, 84],
  [1, 65],
  [32, 46],
];

const hexOut = ring(6, 48, 55, 50, 65);
const hexIn = ring(6, 26, 30, 50, 65);

const dropOut: Point[] = [
  [50, 4],
  [74, 50],
  [88, 84],
  [72, 114],
  [50, 126],
  [28, 114],
  [12, 84],
  [26, 50],
];
const dropIn: Point[] = [
  [50, 44],
  [60, 62],
  [66, 84],
  [60, 98],
  [50, 104],
  [40, 98],
  [34, 84],
  [40, 62],
];

const rhombusOut: Point[] = [
  [50, 18],
  [99, 65],
  [50, 112],
  [1, 65],
];
const rhombusIn: Point[] = [
  [50, 43],
  [74, 65],
  [50, 87],
  [26, 65],
];

const roundOut = ring(8, 49, 49, 50, 65);
const roundIn = ring(8, 29, 29, 50, 65, Math.PI / 8);

const FACETS: Record<StoneShape, { outline: Point[]; facets: Facet[] }> = {
  crystal: {
    outline: [
      [50, 2],
      [84, 34],
      [84, 88],
      [50, 128],
      [16, 88],
      [16, 34],
    ],
    facets: [
      [2, [50, 2], [16, 34], [36, 42]],
      [0, [50, 2], [36, 42], [64, 42]],
      [4, [50, 2], [64, 42], [84, 34]],
      [1, [16, 34], [36, 42], [36, 72], [16, 60]],
      [3, [36, 42], [64, 42], [36, 72]],
      [1, [64, 42], [64, 62], [36, 72]],
      [2, [64, 42], [84, 34], [84, 68], [64, 62]],
      [3, [16, 60], [36, 72], [36, 92], [16, 88]],
      [0, [36, 72], [64, 62], [64, 92], [36, 92]],
      [4, [64, 62], [84, 68], [84, 88], [64, 92]],
      [1, [16, 88], [36, 92], [50, 128]],
      [2, [36, 92], [64, 92], [50, 128]],
      [3, [64, 92], [84, 88], [50, 128]],
    ],
  },
  star: {
    outline: starOut,
    facets: starOut.map((p, i): Facet => {
      const shade = [3, 1, 4, 2, 3, 0, 2, 0][i];
      return [shade, p, starOut[(i + 1) % 8], [50, 65]];
    }),
  },
  hexagon: {
    outline: hexOut,
    facets: [
      ...between(hexOut, hexIn, [3, 4, 2, 1, 0, 2]),
      ...hexIn.map((p, i): Facet => {
        const shade = [1, 2, 0, 3, 1, 0][i];
        return [shade, p, hexIn[(i + 1) % 6], [50, 65]];
      }),
    ],
  },
  drop: {
    outline: dropOut,
    facets: [
      ...between(dropOut, dropIn, [3, 4, 2, 3, 1, 2, 0, 1]),
      [0, ...dropIn.slice(0, 3), [50, 84], ...dropIn.slice(6)],
      [2, ...dropIn.slice(2, 7), [50, 84]],
    ],
  },
  // Wide: a small one in the middle, and two facets on each side.
  rhombus: {
    outline: rhombusOut,
    facets: rhombusOut.flatMap((p, i): Facet[] => {
      const j = (i + 1) % 4;
      return [
        [[4, 2, 3, 1][i], p, rhombusOut[j], rhombusIn[j]],
        [[2, 3, 1, 3][i], p, rhombusIn[j], rhombusIn[i]],
        [[1, 2, 0, 0][i], rhombusIn[i], rhombusIn[j], [50, 65]],
      ];
    }),
  },
  // Lying on its side: the triangle in front, and the long side that goes back from it.
  prism: {
    outline: [
      [34, 34],
      [66, 16],
      [96, 96],
      [64, 114],
      [4, 114],
    ],
    facets: [
      [1, [34, 34], [19, 74], [49, 74]],
      [2, [19, 74], [4, 114], [34, 114]],
      [0, [19, 74], [49, 74], [34, 114]],
      [1, [49, 74], [34, 114], [64, 114]],
      [3, [34, 34], [66, 16], [49, 74]],
      [4, [66, 16], [81, 56], [49, 74]],
      [3, [49, 74], [81, 56], [96, 96]],
      [4, [49, 74], [96, 96], [64, 114]],
    ],
  },
  round: {
    outline: roundOut,
    facets: [
      ...roundOut.map((p, i): Facet => {
        const shade = [4, 3, 2, 1, 0, 1, 2, 3][i];
        return [shade, p, roundOut[(i + 1) % 8], roundIn[i]];
      }),
      ...roundIn.map((p, i): Facet => {
        const j = (i + 1) % 8;
        return [[1, 2, 0, 2, 1, 3, 2, 4][i], p, roundIn[j], roundOut[j]];
      }),
      [0, roundIn[7], roundIn[0], roundIn[1], roundIn[2]],
      [2, roundIn[2], roundIn[3], roundIn[6], roundIn[7]],
      [1, roundIn[3], roundIn[4], roundIn[5], roundIn[6]],
    ],
  },
};

const pathOf = (corners: Point[]) =>
  `M${corners.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}Z`;
const middle = (corners: Point[]) =>
  corners.reduce((sum, [, y]) => sum + y, 0) / corners.length;

export interface Stone {
  outline: string;
  /** Paths, from the bottom up: the order they light up in. */
  facets: { shade: number; d: string }[];
}

function cut(shape: StoneShape): Stone {
  const { outline, facets } = FACETS[shape];
  return {
    outline: pathOf(outline),
    facets: facets
      .map(([shade, ...corners]) => ({ shade, corners }))
      .sort((a, b) => middle(b.corners) - middle(a.corners))
      .map(({ shade, corners }) => ({ shade, d: pathOf(corners) })),
  };
}

const made: Partial<Record<StoneShape, Stone>> = {};

/** Made when first shown: most pages have none. */
export const stoneOf = (shape: StoneShape) => (made[shape] ??= cut(shape));
